// backend/src/routes/pushRoutes.js
import express from 'express';
import { publicoLimiter } from '../middlewares/security.js';
import { autenticar, exigirGestor, registrarLog } from '../middlewares/authMiddleware.js';
import { saveSubscription, simulateDueNotifications } from '../services/pushService.js';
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
    // Agora que usamos 'autenticar', o req.user existe com os dados do token!
    const usuarioId = req.user.userId;
    const { subscription } = req.body;

    // 1. Validação estrita
    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return res.status(400).json({ message: 'Subscription é obrigatória e deve ter um formato válido.' });
    }

    // 2. Salva a subscription usando a identidade real do token (usuarioId),
    // ignorando qualquer dado falso que um atacante tente mandar no body.
    await saveSubscription(usuarioId, subscription);

    // 3. (Opcional, mas recomendado) Registra na auditoria
    await registrarLog(
      usuarioId, 
      'Dispositivo de push notification registrado com sucesso', 
      'push_registrado', 
      req.user.clienteId || null
    );

    res.json({ message: 'Token registrado com segurança.' });
  } catch (err) {
    console.error('[POST /api/registrar-token]', err);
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

export default router;
