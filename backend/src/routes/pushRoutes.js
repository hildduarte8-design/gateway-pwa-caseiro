import express from 'express';
import { publicoLimiter } from '../middlewares/security.js';
import { autenticar, exigirGestor, registrarLog } from '../middlewares/authMiddleware.js';
import { 
  saveSubscription, 
  simulateDueNotifications,
  enviarNotificacaoManual,
  listarSubscriptions,
  revogarSubscription,
  enviarNotificacaoTeste
} from '../services/pushService.js';
import { validarSubscription } from '../schemas/subscriptionSchema.js';
import { env } from '../config/env.js';

const router = express.Router();

// ============ VAPID PUBLIC KEY (público) ============
// Retorna chave pública VAPID pra configurar Web Push
router.get('/vapid-public-key', (req, res) => {
  try {
    const vapidPublicKey = env.vapidPublicKey || process.env.VAPID_PUBLIC_KEY;
    if (!vapidPublicKey) {
      return res.status(500).json({ message: 'VAPID public key não configurada.' });
    }
    res.json({ data: { vapidPublicKey } });
  } catch (err) {
    console.error('[GET /api/vapid-public-key]', err);
    res.status(500).json({ message: 'Erro ao obter chave VAPID.' });
  }
});

// ============ REGISTRAR TOKEN PUSH (🛡️ BLINDADO: Autenticado + Validação Zod) ============
/**
 * ✅ CORRIGIDO CRÍTICO-03
 * 
 * ANTES:
 *   - Sem autenticação
 *   - Aceitava customerId do corpo (qualquer um registrava de outro)
 * 
 * DEPOIS:
 *   - JWT obrigatório (middleware autenticar)
 *   - usuarioId vem do token (seguro)
 *   - Validação com Zod (format, tamanho, type-checking)
 *   - Rate-limiting: máx 5 subscriptions/usuário
 *   - Auditoria: registra cada ação
 */
router.post('/registrar-token', publicoLimiter, autenticar, async (req, res) => {
  try {
    const usuarioId = req.user.userId;
    const { subscription } = req.body;

    // ✅ NOVO: Validação robusta com Zod
    const validacao = validarSubscription(subscription);
    if (!validacao.success) {
      console.warn(`[POST /registrar-token] Validação falhou para usuarioId=${usuarioId}: ${validacao.error}`);
      await registrarLog(
        usuarioId,
        `Falha ao registrar push: ${validacao.error}`,
        'push_validacao_falha',
        req.user.clienteId || null
      );
      return res.status(400).json({ 
        success: false,
        error: validacao.error,
        message: 'Formato de subscription inválido'
      });
    }

    // ✅ Salva com usuarioId do JWT (ownership garantido)
    const resultado = await saveSubscription(usuarioId, validacao.data, req.get('user-agent'));
    
    // ✅ Auditoria
    await registrarLog(
      usuarioId, 
      `Dispositivo de push notification registrado. Endpoint: ${validacao.data.endpoint.substring(0, 50)}...`,
      'push_registrado', 
      req.user.clienteId || null
    );
    
    res.json({ 
      success: true,
      message: 'Token registrado com segurança.',
      subscriptionId: resultado.id,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('[POST /registrar-token]', err);
    
    let status = 500;
    let mensagem = 'Erro ao registrar token de push';
    
    if (err.message.includes('Rate limit')) {
      status = 429;
      mensagem = 'Limite de subscriptions excedido. Máximo 5 por usuário.';
    } else if (err.message.includes('Não encontrado')) {
      status = 404;
      mensagem = 'Usuário não encontrado';
    }
    
    await registrarLog(
      req.user?.userId,
      `Erro ao registrar push: ${err.message}`,
      'push_erro',
      req.user?.clienteId || null
    );

    res.status(status).json({ 
      success: false,
      error: err.message,
      message: mensagem
    });
  }
});

// ============ LISTAR SUBSCRIPTIONS (🆕) ============
/**
 * ✅ NOVO: Usuário lista suas próprias subscriptions
 * 
 * Endpoint: GET /api/push/subscriptions
 * Auth: Obrigatório (JWT)
 */
router.get('/subscriptions', autenticar, async (req, res) => {
  try {
    const usuarioId = req.user.userId;
    const subscriptions = await listarSubscriptions(usuarioId);
    
    res.json({ 
      success: true, 
      data: subscriptions, 
      count: subscriptions.length
    });
  } catch (err) {
    console.error('[GET /subscriptions]', err);
    res.status(500).json({ 
      success: false,
      message: 'Erro ao listar subscriptions.' 
    });
  }
});

// ============ REVOGAR SUBSCRIPTION (🆕) ============
/**
 * ✅ NOVO: Usuário revoga uma de suas subscriptions
 * 
 * Endpoint: DELETE /api/push/subscriptions/:id
 * Auth: Obrigatório (JWT)
 * Ownership: Validado (user só revoga suas próprias)
 */
router.delete('/subscriptions/:id', autenticar, async (req, res) => {
  try {
    const usuarioId = req.user.userId;
    const subscriptionId = req.params.id;

    await revogarSubscription(usuarioId, subscriptionId);
    
    await registrarLog(
      usuarioId, 
      `Subscription revogada. ID: ${subscriptionId}`,
      'push_revogado', 
      req.user.clienteId || null
    );

    res.json({ 
      success: true, 
      message: 'Subscription revogada com sucesso.' 
    });
  } catch (err) {
    console.error('[DELETE /subscriptions/:id]', err);
    
    let status = 500;
    if (err.message.includes('Não encontrada')) {
      status = 404;
    } else if (err.message.includes('Não autorizado')) {
      status = 403;
    }

    res.status(status).json({ 
      success: false,
      message: err.message || 'Erro ao revogar subscription.' 
    });
  }
});

// ============ TESTE NOTIFICAÇÃO (🆕) ============
/**
 * ✅ NOVO: Envia notificação de teste pro usuário
 * 
 * Endpoint: POST /api/push/teste-notificacao
 * Auth: Obrigatório (JWT)
 * Use-case: Validar que notificações estão funcionando
 */
router.post('/teste-notificacao', autenticar, async (req, res) => {
  try {
    const usuarioId = req.user.userId;

    await enviarNotificacaoTeste(usuarioId);
    
    await registrarLog(
      usuarioId, 
      'Notificação de teste enviada com sucesso',
      'push_teste', 
      req.user.clienteId || null
    );

    res.json({ 
      success: true, 
      message: 'Notificação de teste enviada. Verifique seu dispositivo!' 
    });
  } catch (err) {
    console.error('[POST /teste-notificacao]', err);
    res.status(500).json({ 
      success: false,
      message: err.message || 'Erro ao enviar notificação de teste.' 
    });
  }
});

// ============ SIMULAR NOTIFICAÇÕES DE VENCIMENTO (ADMIN) ============
// (Mantido do código original - cron diário)
router.post('/simular-cron-vencimento', autenticar, exigirGestor, async (req, res) => {
  try {
    console.log('[SIMULAÇÃO] Iniciando simulação de notificações de vencimento...');
    const resultado = await simulateDueNotifications();
    console.log(`[SIMULAÇÃO] Notificações enviadas: ${resultado.enviados}`);
    
    await registrarLog(
      req.user.userId,
      `Simulação de notificações executada. Enviadas: ${resultado.enviados}`,
      'push_simulacao_cron',
      req.user.clienteId || null
    );

    res.json({
      message: 'Simulação de notificações concluída.',
      data: {
        notificacoesEnviadas: resultado.enviados,
        notificacoesFalhadas: resultado.falhas,
        totalSelecionados: resultado.totalSelecionados,
      },
    });
  } catch (err) {
    console.error('[POST /simular-cron-vencimento]', err);
    res.status(500).json({ message: 'Erro ao simular notificações.' });
  }
});

// ============ NOTIFICAÇÃO MANUAL (ADMIN) ============
/**
 * Endpoint para gestor notificar um cliente manualmente sobre cobrança
 * 
 * Antes era: POST /api/notificar-cliente-cobranca/:customerId
 * Agora consolidado em: POST /api/push/notificar-cliente
 * 
 * Body: { customerId: number }
 * Auth: Obrigatório (JWT + exigirGestor)
 */
router.post('/notificar-cliente', autenticar, exigirGestor, async (req, res) => {
  try {
    const { customerId } = req.body;

    if (!customerId) {
      return res.status(400).json({ 
        success: false,
        message: 'customerId é obrigatório' 
      });
    }

    const resultado = await enviarNotificacaoManual(customerId);
    
    await registrarLog(
      req.user.userId,
      `Notificação manual enviada para cliente ${customerId}. Enviadas: ${resultado.enviados}`,
      'push_manual',
      customerId
    );

    res.json({
      success: resultado.enviados > 0,
      message: resultado.message || 'Notificação enviada com sucesso.',
      data: {
        totalSelecionados: resultado.totalSelecionados,
        enviados: resultado.enviados,
        falhas: resultado.falhas,
      },
    });
  } catch (err) {
    console.error('[POST /notificar-cliente]', err);
    res.status(500).json({ 
      success: false,
      message: 'Erro ao enviar notificação.' 
    });
  }
});

export default router;
