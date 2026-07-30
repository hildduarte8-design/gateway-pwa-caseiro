// backend/src/routes/pushRoutes.js
import express from 'express';
import { publicoLimiter } from '../middlewares/security.js';
import { autenticar, exigirGestor, registrarLog } from '../middlewares/authMiddleware.js';
import { saveSubscription, simulateDueNotifications, listarSubscriptions, revogarSubscription, enviarNotificacaoTeste } from '../services/pushService.js';
import { validarSubscription } from '../schemas/subscriptionSchema.js';
import { env } from '../config/env.js';

const router = express.Router();

// ============ VAPID PUBLIC KEY (público) ============

// Retorna chave pública VAPID pra configurar Web Push
router.get('/vapid-public-key', (req, res) => {
  try {
    // 🐛 CORRIGIDO: mudou de env.VAPID_PUBLIC_KEY para env.vapidPublicKey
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

// ============ REGISTRAR TOKEN PUSH (🛡️ BLINDADO: Autenticado e Corrigido) ============

// Registra token de Web Push Notification de forma segura
router.post('/registrar-token', publicoLimiter, autenticar, async (req, res) => {
  try {
    const usuarioId = req.user.userId;
    const { subscription } = req.body;

    // ✅ NOVA: Validação com Zod (mais robusta)
    const validacao = validarSubscription(subscription);
    if (!validacao.success) {
      return res.status(400).json({ 
        success: false,
        error: validacao.error,
        message: 'Formato de subscription inválido'
      });
    }

    // ✅ Salva com a identidade real do token
    await saveSubscription(usuarioId, validacao.data);
    
    // ✅ Registra auditoria
    await registrarLog(
      usuarioId, 
      'Dispositivo de push notification registrado com sucesso', 
      'push_registrado', 
      req.user.clienteId || null
    );
    
    res.json({ 
      success: true,
      message: 'Token registrado com segurança.' 
    });
  } catch (err) {
    console.error('[POST /registrar-token]', err);
    res.status(500).json({ message: 'Erro ao registrar token de push.' });
  }
});

// ============ SIMULAR NOTIFICAÇÕES DE VENCIMENTO (ADMIN) ============

// Simula o disparo de notificações (útil pra testar)
router.post('/simular-cron-vencimento', autenticar, exigirGestor, async (req, res) => {
  try {
    console.log('[SIMULAÇÃO] Iniciando simulação de notificações de vencimento...');

    const resultado = await simulateDueNotifications();

    console.log(`[SIMULAÇÃO] Notificações enviadas: ${resultado.enviadas}`);

    res.json({
      message: 'Simulação de notificações concluída.',
      data: {
        notificacoesEnviadas: resultado.enviadas,
        clientesNotificados: resultado.clientes,
      },
    });
  } catch (err) {
    console.error('[POST /api/simular-cron-vencimento]', err);
    res.status(500).json({ message: 'Erro ao simular notificações.' });
  }
});

// ============ LISTAR SUBSCRIPTIONS (novo) ============
router.get('/subscriptions', autenticar, async (req, res) => {
  try {
    const usuarioId = req.user.userId;
    const subscriptions = await listarSubscriptions(usuarioId);
    res.json({ success: true, data: subscriptions, count: subscriptions.length });
  } catch (err) {
    console.error('[GET /subscriptions]', err);
    res.status(500).json({ message: 'Erro ao listar subscriptions.' });
  }
});

// ============ REVOGAR SUBSCRIPTION (novo) ============
router.delete('/subscriptions/:id', autenticar, async (req, res) => {
  try {
    const usuarioId = req.user.userId;
    const subscriptionId = req.params.id;
    await revogarSubscription(usuarioId, subscriptionId);
    await registrarLog(usuarioId, 'Subscription revogada', 'push_revogado', req.user.clienteId || null);
    res.json({ success: true, message: 'Subscription revogada com sucesso.' });
  } catch (err) {
    console.error('[DELETE /subscriptions/:id]', err);
    let status = 500;
    if (err.message.includes('Não encontrada')) status = 404;
    if (err.message.includes('Não autorizado')) status = 403;
    res.status(status).json({ message: err.message });
  }
});

// ============ TESTE NOTIFICAÇÃO (novo) ============
router.post('/teste-notificacao', autenticar, async (req, res) => {
  try {
    const usuarioId = req.user.userId;
    await enviarNotificacaoTeste(usuarioId);
    await registrarLog(usuarioId, 'Notificação de teste enviada', 'push_teste', req.user.clienteId || null);
    res.json({ success: true, message: 'Notificação de teste enviada.' });
  } catch (err) {
    console.error('[POST /teste-notificacao]', err);
    res.status(500).json({ message: err.message });
  }
});

export default router;
