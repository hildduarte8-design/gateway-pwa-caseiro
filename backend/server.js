const express = require('express');
const webpush = require('web-push');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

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

// Banco de dados simulado em memória
let clientes = [];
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
app.post('/api/registar-token', (req, res) => {
  const subscription = req.body;
  clientes.push({ id: clientes.length + 1, nome: "Cliente Imperial", subscription: subscription });
  console.log('Novo dispositivo móvel registrado com sucesso! Total:', clientes.length);
  res.status(201).json({ message: 'Token guardado com sucesso.' });
});

// Rota/Gatilho que simula a rotina verificando faturas próximas do vencimento
app.post('/api/simular-cron-vencimento', (req, res) => {
  console.log('Executando rotina de checagem de vencimentos...');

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

  Promise.all(promessas).then(() => {
    res.json({ message: `Disparos concluídos. Enviados: ${enviados}, Falhas: ${falhas}` });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor do Gateway rodando na porta ${PORT}`));
