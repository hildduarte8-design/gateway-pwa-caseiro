const express = require('express');
const webpush = require('web-push');
const cors = require('cors');
const { Pool } = require('pg');
const { MercadoPagoConfig, Preference } = require('mercadopago');

const app = express();
app.use(cors());
app.use(express.json());

// PostgreSQL
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function inicializarBanco() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS clientes (
      id SERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      subscription JSONB NOT NULL,
      criado_em TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('Banco de dados pronto.');
}
inicializarBanco().catch(err => console.error('Erro ao inicializar banco:', err));

// VAPID
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;

if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
  console.error("⚠️ ERRO: Variáveis VAPID não configuradas!");
}

webpush.setVapidDetails(
  'mailto:exemplo@teudominio.com',
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY
);

// Mercado Pago
const mpClient = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN
});

// Rota de verificação
app.get('/', (req, res) => {
  res.json({ status: 'Backend Gateway Imperial rodando!' });
});

// Rota VAPID public key
app.get('/api/vapid-public-key', (req, res) => {
  res.json({ publicKey: VAPID_PUBLIC_KEY });
});

// Rota registrar token push
app.post('/api/registar-token', async (req, res) => {
  const subscription = req.body;
  try {
    await pool.query(
      'INSERT INTO clientes (nome, subscription) VALUES ($1, $2)',
      ['Cliente Imperial', JSON.stringify(subscription)]
    );
    console.log('Dispositivo registrado com sucesso!');
    res.status(201).json({ message: 'Token guardado com sucesso.' });
  } catch (err) {
    console.error('Erro ao salvar token:', err);
    res.status(500).json({ message: 'Erro ao guardar token.' });
  }
});

// Rota simular disparo de notificação
app.post('/api/simular-cron-vencimento', async (req, res) => {
  try {
    const resultado = await pool.query('SELECT * FROM clientes');
    const clientes = resultado.rows;

    if (clientes.length === 0) {
      return res.status(400).json({ message: 'Nenhum dispositivo cadastrado ainda.' });
    }

    let enviados = 0;
    let falhas = 0;

    const promessas = clientes.map(cliente => {
      const payload = JSON.stringify({
        title: '🚨 Alerta de Fatura!',
        body: `Sua fatura Imperial de R$ 150,00 vence hoje. Clique aqui para pagar.`
      });
      return webpush.sendNotification(cliente.subscription, payload)
        .then(() => { enviados++; })
        .catch(err => { falhas++; console.error('Erro push:', err.message); });
    });

    await Promise.all(promessas);
    res.json({ message: `Disparos concluídos. Enviados: ${enviados}, Falhas: ${falhas}` });
  } catch (err) {
    console.error('Erro:', err);
    res.status(500).json({ message: 'Erro ao processar disparo.' });
  }
});

// ✅ NOVO — Rota gerar pagamento Mercado Pago (Checkout Pro)
app.post('/api/gerar-pagamento', async (req, res) => {
  try {
    const preference = new Preference(mpClient);
    const result = await preference.create({
      body: {
        items: [
          {
            title: 'Fatura #1024 — Gateway Imperial',
            quantity: 1,
            unit_price: 150.00,
            currency_id: 'BRL'
          }
        ],
        back_urls: {
          success: 'https://gateway-pwa-caseiro.vercel.app?status=sucesso',
          failure: 'https://gateway-pwa-caseiro.vercel.app?status=falha',
          pending: 'https://gateway-pwa-caseiro.vercel.app?status=pendente'
        },
        auto_return: 'approved',
        statement_descriptor: 'GATEWAY IMPERIAL'
      }
    });

    res.json({
      id: result.id,
      init_point: result.init_point,        // link produção
      sandbox_init_point: result.sandbox_init_point  // link teste
    });
  } catch (err) {
    console.error('Erro ao gerar pagamento:', err);
    res.status(500).json({ message: 'Erro ao gerar pagamento.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor do Gateway rodando na porta ${PORT}`));
