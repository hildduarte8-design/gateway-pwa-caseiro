const express = require('express');
const webpush = require('web-push');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

// Conexão com o banco PostgreSQL do Render
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// Cria a tabela de clientes/subscriptions automaticamente, se não existir
async function inicializarBanco() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS clientes (
      id SERIAL PRIMARY KEY,
      nome TEXT NOT NULL,
      subscription JSONB NOT NULL,
      criado_em TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('Banco de dados pronto (tabela clientes verificada).');
}
inicializarBanco().catch(err => console.error('Erro ao inicializar banco:', err));

// Chaves VAPID fixas, lidas das variáveis de ambiente do Render
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;

if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
  console.error("⚠️ ERRO: As variáveis VAPID_PUBLIC_KEY e VAPID_PRIVATE_KEY precisam ser configuradas no Render!");
}

webpush.setVapidDetails(
  'mailto:exemplo@teudominio.com',
  VAPID_PUBLIC_KEY,
  VAPID_PRIVATE_KEY
);

// Cobranças ainda simuladas em memória (pode evoluir para tabela própria depois)
let cobrancas = [
  { id: 1024, valor: 150.00, vencimento: 'Hoje', status: 'PENDENTE' }
];

// Rota de verificação rápida (útil para checar se o backend está no ar)
app.get('/', (req, res) => {
  res.json({ status: 'Backend Gateway Imperial rodando!' });
});

// Rota que expõe a chave pública fixa para o Frontend
app.get('/api/vapid-public-key', (req, res) => {
  res.json({ publicKey: VAPID_PUBLIC_KEY });
});

// Rota para o Frontend registrar o Token de Notificação (Subscription) do telemóvel
app.post('/api/registar-token', async (req, res) => {
  const subscription = req.body;
  try {
    await pool.query(
      'INSERT INTO clientes (nome, subscription) VALUES ($1, $2)',
      ['Cliente Imperial', JSON.stringify(subscription)]
    );
    console.log('Novo dispositivo móvel registrado com sucesso no banco!');
    res.status(201).json({ message: 'Token guardado com sucesso.' });
  } catch (err) {
    console.error('Erro ao salvar token:', err);
    res.status(500).json({ message: 'Erro ao guardar token.' });
  }
});

// Rota/Gatilho que simula a rotina verificando faturas próximas do vencimento
app.post('/api/simular-cron-vencimento', async (req, res) => {
  console.log('Executando rotina de checagem de vencimentos...');

  try {
    const resultado = await pool.query('SELECT * FROM clientes');
    const clientes = resultado.rows;

    if (clientes.length === 0) {
      return res.status(400).json({ message: 'Nenhum telemóvel cadastrado ainda. Abra o link da Vercel no celular primeiro!' });
    }

    let enviados = 0;
    let falhas = 0;

    const promessas = clientes.map(cliente => {
      const payload = JSON.stringify({
        title: '🚨 Alerta de Fatura!',
        body: `Olá, a sua fatura Imperial de R$ 150,00 vence hoje. Clique aqui para pagar.`
      });

      return webpush.sendNotification(cliente.subscription, payload)
        .then(() => { enviados++; })
        .catch(err => {
          falhas++;
          console.error('Erro ao enviar notificação:', err.message);
        });
    });

    await Promise.all(promessas);
    res.json({ message: `Disparos concluídos. Enviados: ${enviados}, Falhas: ${falhas}` });
  } catch (err) {
    console.error('Erro ao buscar clientes:', err);
    res.status(500).json({ message: 'Erro ao processar disparo.' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor do Gateway rodando na porta ${PORT}`));
