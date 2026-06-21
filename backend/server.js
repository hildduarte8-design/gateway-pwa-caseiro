const express = require('express');
const webpush = require('web-push');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Gerar chaves VAPID para identificar o teu servidor de notificações de forma segura
// Num ambiente real, estas chaves ficam fixas. Aqui geramos automaticamente para testes.
const vapidKeys = webpush.generateVAPIDKeys();
webpush.setVapidDetails(
  'mailto:exemplo@teudominio.com',
  vapidKeys.publicKey,
  vapidKeys.privateKey
);

// Banco de dados simulado em memória
let clientes = [];
let cobrancas = [
  { id: 1024, valor: 150.00, vencimento: 'Hoje', status: 'PENDENTE' }
];

// Rota para o Frontend consultar as chaves públicas do servidor
app.get('/api/vapid-public-key', (req, res) => {
  res.json({ publicKey: vapidKeys.publicKey });
});

// Rota para o Frontend registar o Token de Notificação (Subscription) do telemóvel
app.post('/api/registar-token', (req, res) => {
  const subscription = req.body;
  // Guardamos o token do dispositivo no nosso "banco de dados"
  clientes.push({ id: 1, nome: "Hildcarlisson", subscription: subscription });
  console.log('Novo dispositivo móvel registado com sucesso!');
  res.status(201).json({ message: 'Token guardado com sucesso.' });
});

// Rota/Gatilho que simula a rotina do Asaas verificando faturas próximas do vencimento
app.post('/api/simular-cron-vencimento', (req, res) => {
  console.log('A executar rotina de checagem de vencimentos...');
  
  // Varre os clientes registados e envia o Push simulando o vencimento
  clientes.forEach(cliente => {
    const payload = JSON.stringify({
      title: '🚨 Alerta de Fatura!',
      body: `Olá ${cliente.nome}, a tua fatura de R$ 150,00 vence hoje. Clica aqui para pagar.`
    });

    webpush.sendNotification(cliente.subscription, payload)
      .then(() => console.log(`Notificação enviada para ${cliente.nome}`))
      .catch(err => console.error('Erro ao enviar notificação:', err));
  });

  res.json({ message: 'Disparos de teste executados!' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor do Gateway a rodar na porta ${PORT}`));
