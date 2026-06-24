import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './db.js';
import { saveSubscription, simulateDueNotifications } from './services/pushService.js';
import { env } from './config/env.js';
import { MercadoPago } from 'mercadopago';

// ============================================
// SETUP
// ============================================
const app = express();
const PORT = env.port;
const FRONTEND_URL = env.frontendUrl;

// Middleware
app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());

// Configurar Mercado Pago
const client = new MercadoPago({
  accessToken: env.mercadoPagoAccessToken,
});

// ============================================
// ROTAS DE SAÚDE
// ============================================
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/', (req, res) => {
  res.json({ message: '🚀 Backend Gateway Imperial rodando!' });
});

// ============================================
// OBTER CHAVE VAPID PÚBLICA
// ============================================
app.get('/api/vapid-public-key', (req, res) => {
  res.json({ publicKey: env.vapidPublicKey });
});

// ============================================
// 1. REGISTRAR TOKEN DE PUSH
// ============================================
app.post('/api/registar-token', async (req, res) => {
  try {
    const { customerId, subscription, userAgent } = req.body;

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({
        message: 'Subscription inválida. endpoint é obrigatório.',
      });
    }

    const result = await saveSubscription({
      customerId,
      subscription,
      userAgent,
    });

    res.status(201).json({
      message: 'Token registado com sucesso.',
      data: result,
    });
  } catch (err) {
    console.error('[POST /api/registar-token]', err);
    res.status(500).json({
      message: err instanceof Error ? err.message : 'Erro ao registar token.',
    });
  }
});

// ============================================
// 2. SIMULAR NOTIFICAÇÕES DE VENCIMENTO
// ============================================
app.post('/api/simular-cron-vencimento', async (req, res) => {
  try {
    const { customerId, cobrancaId, modo = 'lote' } = req.body;

    const result = await simulateDueNotifications({
      customerId,
      cobrancaId,
      modo,
    });

    res.json({
      message: `Notificações simuladas. Enviadas: ${result.enviados}/${result.totalSelecionados}`,
      data: result,
    });
  } catch (err) {
    console.error('[POST /api/simular-cron-vencimento]', err);
    res.status(500).json({
      message: err instanceof Error ? err.message : 'Erro ao simular notificações.',
    });
  }
});

// ============================================
// 3. BUSCAR COBRANÇAS DO CLIENTE
// ============================================
app.get('/api/cobrancas/:customerId', async (req, res) => {
  try {
    const { customerId } = req.params;

    const query = `
      SELECT
        id,
        cliente_id as "clienteId",
        descricao,
        valor,
        vencimento,
        status,
        checkout_url as "checkoutUrl"
      FROM cobrancas
      WHERE cliente_id = $1
      ORDER BY vencimento DESC
    `;

    const { rows } = await pool.query(query, [customerId]);

    res.json({
      data: rows,
      total: rows.length,
    });
  } catch (err) {
    console.error('[GET /api/cobrancas/:customerId]', err);
    res.status(500).json({
      message: err instanceof Error ? err.message : 'Erro ao buscar cobranças.',
    });
  }
});

// ============================================
// 4. GERAR CHECKOUT MERCADO PAGO
// ============================================
app.post('/api/gerar-pagamento', async (req, res) => {
  try {
    const { customerId, cobrancaId, valor, descricao } = req.body;

    if (!customerId || !cobrancaId || !valor) {
      return res.status(400).json({
        message: 'customerId, cobrancaId e valor são obrigatórios.',
      });
    }

    // Criar preferência no Mercado Pago
    const preference = {
      items: [
        {
          id: cobrancaId,
          title: descricao || 'Cobrança',
          unit_price: parseFloat(valor),
          quantity: 1,
          currency_id: 'BRL',
        },
      ],
      payer: {
        email: `customer-${customerId}@gateway-imperial.local`,
      },
      back_urls: {
        success: `${FRONTEND_URL}/dashboard?status=success&cobrancaId=${cobrancaId}`,
        failure: `${FRONTEND_URL}/dashboard?status=failure&cobrancaId=${cobrancaId}`,
        pending: `${FRONTEND_URL}/dashboard?status=pending&cobrancaId=${cobrancaId}`,
      },
      auto_return: 'approved',
      external_reference: `${customerId}-${cobrancaId}`,
    };

    const mpPreference = await client.preference.create({
      body: preference,
    });

    // Salvar URL de checkout no banco
    if (mpPreference.id) {
      const checkoutUrl = mpPreference.init_point;
      const updateQuery = `
        UPDATE cobrancas
        SET checkout_url = $1
        WHERE id = $2
      `;
      await pool.query(updateQuery, [checkoutUrl, cobrancaId]);
    }

    res.json({
      message: 'Preferência de checkout criada com sucesso.',
      checkoutUrl: mpPreference.init_point,
      preferenceId: mpPreference.id,
    });
  } catch (err) {
    console.error('[POST /api/gerar-pagamento]', err);
    res.status(500).json({
      message: err instanceof Error ? err.message : 'Erro ao gerar pagamento.',
    });
  }
});

// ============================================
// 5. WEBHOOK DO MERCADO PAGO (OPCIONAL)
// ============================================
app.post('/api/webhook/mercado-pago', async (req, res) => {
  try {
    const { type, data } = req.body;

    if (type === 'payment') {
      const paymentId = data.id;
      const externalReference = data.external_reference;

      console.log(`[WEBHOOK MP] Pagamento ${paymentId} - Referência: ${externalReference}`);

      // Aqui você poderia atualizar o status da cobrança no banco
      // UPDATE cobrancas SET status = 'PAID' WHERE id = ...
    }

    res.json({ received: true });
  } catch (err) {
    console.error('[POST /api/webhook/mercado-pago]', err);
    res.status(500).json({
      message: 'Erro ao processar webhook.',
    });
  }
});

// ============================================
// 6. DELETAR INSCRIÇÃO DE PUSH (CLEANUP)
// ============================================
app.post('/api/deletar-inscrição', async (req, res) => {
  try {
    const { endpoint } = req.body;

    if (!endpoint) {
      return res.status(400).json({
        message: 'endpoint é obrigatório.',
      });
    }

    const query = `
      DELETE FROM push_subscriptions
      WHERE endpoint = $1
      RETURNING id, endpoint
    `;

    const { rows } = await pool.query(query, [endpoint]);

    if (rows.length === 0) {
      return res.status(404).json({
        message: 'Inscrição não encontrada.',
      });
    }

    res.json({
      message: 'Inscrição removida com sucesso.',
      data: rows[0],
    });
  } catch (err) {
    console.error('[POST /api/deletar-inscrição]', err);
    res.status(500).json({
      message: err instanceof Error ? err.message : 'Erro ao deletar inscrição.',
    });
  }
});

// ============================================
// TRATAMENTO DE ERROS 404
// ============================================
app.use((req, res) => {
  res.status(404).json({
    message: `Rota não encontrada: ${req.method} ${req.path}`,
  });
});

// ============================================
// INICIAR SERVIDOR
// ============================================
app.listen(PORT, () => {
  console.log(`🚀 Backend rodando em http://localhost:${PORT}`);
  console.log(`📌 CORS permitido de: ${FRONTEND_URL}`);
  console.log(`✅ Service: Gateway Imperial`);
});

export default app;
