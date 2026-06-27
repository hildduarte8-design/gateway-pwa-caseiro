import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './db.js';
import { saveSubscription, simulateDueNotifications } from './services/pushService.js';
import { env } from './config/env.js';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { iniciarCronCobrancas, testarEnvioManual } from './services/cronService.js';

// ============================================
// SETUP
// ============================================
const app = express();
const PORT = env.port || process.env.PORT || 3333;
const FRONTEND_URL = env.frontendUrl || process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());
iniciarCronCobrancas();

// ============================================
// ROTA TEMPORÁRIA — SEED
// ============================================
app.get('/api/seed-dados', async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    await pool.query(`
      INSERT INTO cobrancas (cliente_id, valor, descricao, vencimento, status)
      VALUES
        (1, 150.00, 'Fatura #1024 — Serviços Prestados', CURRENT_DATE, 'PENDENTE'),
        (1, 250.00, 'Fatura #1025 — Consultoria', CURRENT_DATE + 5, 'PENDENTE'),
        (1, 500.00, 'Fatura #1026 — Desenvolvimento', CURRENT_DATE + 10, 'PENDENTE');
    `);
    res.send('<h1>✅ Dados de teste inseridos!</h1>');
  } catch (error) {
    res.send('<h1>❌ Erro:</h1><p>' + error.message + '</p>');
  }
});

// ============================================
// ROTA TEMPORÁRIA — MIGRATION TELEFONE
// ============================================
app.get('/api/migration-telefone', async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    await pool.query(`
      ALTER TABLE clientes 
      ADD COLUMN IF NOT EXISTS telefone VARCHAR(20) NOT NULL DEFAULT '';
    `);
    res.send('<h1>✅ Campo telefone adicionado!</h1>');
  } catch (error) {
    res.send('<h1>❌ Erro:</h1><p>' + error.message + '</p>');
  }
});

// Configurar Mercado Pago
const mpClient = new MercadoPagoConfig({
  accessToken: env.mercadoPagoAccessToken || process.env.MERCADO_PAGO_ACCESS_TOKEN,
});

// ============================================
// SAÚDE
// ============================================
app.get('/', (req, res) => {
  res.json({ message: '🚀 Backend Gateway Imperial rodando!' });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ============================================
// VAPID PUBLIC KEY
// ============================================
app.get('/api/vapid-public-key', (req, res) => {
  const key = env.vapidPublicKey || process.env.VAPID_PUBLIC_KEY;
  res.json({ publicKey: key });
});

// ============================================
// 1. REGISTRAR TOKEN DE PUSH
// ============================================
app.post('/api/registar-token', async (req, res) => {
  try {
    const { customerId, subscription, userAgent } = req.body;
    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ message: 'Subscription inválida.' });
    }
    const result = await saveSubscription({ customerId, subscription, userAgent });
    res.status(201).json({ message: 'Token registado com sucesso.', data: result });
  } catch (err) {
    console.error('[POST /api/registar-token]', err);
    res.status(500).json({ message: err.message || 'Erro ao registar token.' });
  }
});

// ============================================
// 2. SIMULAR NOTIFICAÇÕES DE VENCIMENTO
// ============================================
app.post('/api/simular-cron-vencimento', async (req, res) => {
  try {
    const { customerId, cobrancaId, modo = 'lote' } = req.body;
    const result = await simulateDueNotifications({ customerId, cobrancaId, modo });
    res.json({
      message: `Notificações simuladas. Enviadas: ${result.enviados}/${result.totalSelecionados}`,
      data: result,
    });
  } catch (err) {
    console.error('[POST /api/simular-cron-vencimento]', err);
    res.status(500).json({ message: err.message || 'Erro ao simular notificações.' });
  }
});

// ============================================
// 3. BUSCAR COBRANÇAS
// ============================================
app.get('/api/cobrancas/:customerId', async (req, res) => {
  try {
    const { customerId } = req.params;
    const { rows } = await pool.query(
      `SELECT id, cliente_id as "clienteId", descricao, valor, vencimento, status, checkout_url as "checkoutUrl"
       FROM cobrancas WHERE cliente_id = $1 ORDER BY vencimento DESC`,
      [customerId]
    );
    res.json({ data: rows, total: rows.length });
  } catch (err) {
    console.error('[GET /api/cobrancas]', err);
    res.status(500).json({ message: err.message || 'Erro ao buscar cobranças.' });
  }
});

// ============================================
// 4. GERAR CHECKOUT MERCADO PAGO
// ============================================
app.post('/api/gerar-pagamento', async (req, res) => {
  try {
    const { customerId, cobrancaId, valor, descricao } = req.body;
    if (!customerId || !cobrancaId || !valor) {
      return res.status(400).json({ message: 'customerId, cobrancaId e valor são obrigatórios.' });
    }
    const preference = new Preference(mpClient);
    const result = await preference.create({
      body: {
        items: [
          {
            id: String(cobrancaId),
            title: descricao || 'Cobrança',
            unit_price: parseFloat(valor),
            quantity: 1,
            currency_id: 'BRL',
          },
        ],
        back_urls: {
          success: `${FRONTEND_URL}?status=success&cobrancaId=${cobrancaId}`,
          failure: `${FRONTEND_URL}?status=failure&cobrancaId=${cobrancaId}`,
          pending: `${FRONTEND_URL}?status=pending&cobrancaId=${cobrancaId}`,
        },
        auto_return: 'approved',
        external_reference: `${customerId}-${cobrancaId}`,
      },
    });
    if (result.id) {
      await pool.query(
        `UPDATE cobrancas SET checkout_url = $1 WHERE id = $2`,
        [result.init_point, cobrancaId]
      );
    }
    res.json({
      message: 'Checkout criado com sucesso.',
      checkoutUrl: result.init_point,
      preferenceId: result.id,
    });
  } catch (err) {
    console.error('[POST /api/gerar-pagamento]', err);
    res.status(500).json({ message: err.message || 'Erro ao gerar pagamento.' });
  }
});

// ============================================
// 5. WEBHOOK MERCADO PAGO
// ============================================
app.post('/api/webhook/mercado-pago', async (req, res) => {
  try {
    const { type, data } = req.body;
    if (type === 'payment') {
      console.log(`[WEBHOOK MP] Pagamento ${data.id}`);
    }
    res.json({ received: true });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao processar webhook.' });
  }
});

// ============================================
// 6. TESTAR ENVIO WHATSAPP MANUALMENTE
// ============================================
app.post('/api/testar-envio-whatsapp', async (req, res) => {
  try {
    const resultado = await testarEnvioManual();
    res.json({ message: 'Teste de envio executado.', resultado });
  } catch (error) {
    console.error('[POST /api/testar-envio-whatsapp]', error);
    res.status(500).json({ message: error.message || 'Erro ao testar envio.' });
  }
});
// ============================================
// ROTA TEMPORÁRIA — SEED TELEFONE
// ============================================
app.get('/api/seed-telefone', async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    await pool.query(`
      UPDATE clientes SET telefone = '5516992488817' WHERE id = 1;
    `);
    res.send('<h1>✅ Telefone atualizado!</h1>');
  } catch (error) {
    res.send('<h1>❌ Erro:</h1><p>' + error.message + '</p>');
  }
});
// ============================================
// 7. QR CODE WHATSAPP
// ============================================
import { getCurrentQR } from './services/whatsappSession.js';
import qrcode from 'qrcode';

app.get('/api/whatsapp-qr', async (req, res) => {
  const qr = getCurrentQR();
  if (!qr) {
    return res.send('<h1>Nenhum QR disponível. Dispare /api/testar-envio-whatsapp primeiro.</h1>');
  }
  try {
    const qrImage = await qrcode.toDataURL(qr);
    res.send(`<html><body style="text-align:center"><h2>Escaneie com o WhatsApp</h2><img src="${qrImage}" /></body></html>`);
  } catch (e) {
    res.status(500).send('Erro ao gerar QR');
  }
});
// ============================================
// 404
// ============================================
app.use((req, res) => {
  res.status(404).json({ message: `Rota não encontrada: ${req.method} ${req.path}` });
});

// ============================================
// INICIAR
// ============================================
app.listen(PORT, () => {
  console.log(`🚀 Backend rodando na porta ${PORT}`);
  console.log(`📌 CORS: ${FRONTEND_URL}`);
});

export default app;
