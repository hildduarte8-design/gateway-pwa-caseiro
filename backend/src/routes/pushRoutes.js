// backend/src/routes/pushRoutes.js
import express from 'express';
import { publicoLimiter } from '../middlewares/security.js';
import { autenticar, exigirGestor } from '../middlewares/authMiddleware.js';
import { saveSubscription, simulateDueNotifications } from '../services/pushService.js';
import { env } from '../config/env.js';

const router = express.Router();

// ============ VAPID PUBLIC KEY (público) ============

// Retorna chave pública VAPID pra configurar Web Push
router.get('/vapid-public-key', (req, res) => {
  try {
    const vapidPublicKey = env.VAPID_PUBLIC_KEY;

    if (!vapidPublicKey) {
      return res.status(500).json({ message: 'VAPID public key não configurada.' });
    }

    res.json({ data: { vapidPublicKey } });
  } catch (err) {
    console.error('[GET /api/vapid-public-key]', err);
    res.status(500).json({ message: 'Erro ao obter chave VAPID.' });
  }
});

// ============ REGISTRAR TOKEN PUSH (público, com rate limit) ============

// Registra token de Web Push Notification
router.post('/registar-token', publicoLimiter, async (req, res) => {
  try {
    const { subscription, usuarioId } = req.body;

    if (!subscription) {
      return res.status(400).json({ message: 'Subscription é obrigatória.' });
    }

    // Salva ou atualiza subscription
    await saveSubscription(usuarioId, subscription);

    res.json({ message: 'Token registrado com sucesso.' });
  } catch (err) {
    console.error('[POST /api/registar-token]', err);
    res.status(500).json({ message: 'Erro ao registrar token.' });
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