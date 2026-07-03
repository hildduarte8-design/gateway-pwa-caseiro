import { enviarTesteHelloWorld, notificarNovaCobranca, notificarPagamentoConfirmado, notificarVencimentoProximo, notificarCobrancaAtrasada } from './services/whatsappService.js';
import { registrarUsuario, loginUsuario, verificarToken, atualizarFotoPerfil, trocarSenha, criarClienteComUsuario, listarClientes, editarCliente, removerCliente } from './services/authService.js';
import { uploadFotoPerfil } from './services/uploadService.js';
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './db.js';
import { saveSubscription, simulateDueNotifications } from './services/pushService.js';
import { env } from './config/env.js';
import { MercadoPagoConfig, Preference } from 'mercadopago';
import { iniciarCronCobrancas } from './services/cronService.js';
import multer from 'multer';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB máximo
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Apenas imagens são permitidas'));
    }
    cb(null, true);
  },
});

// Middleware simples de autenticação
function autenticar(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ message: 'Token não fornecido' });
  try {
    const token = authHeader.split(' ')[1];
    req.usuario = verificarToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token inválido ou expirado' });
  }
}

// Middleware que exige role de gestor (admin)
function exigirGestor(req, res, next) {
  if (req.usuario?.role !== 'gestor') {
    return res.status(403).json({ message: 'Acesso restrito a gestores.' });
  }
  next();
}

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
// AUTH — UPLOAD DE FOTO DE PERFIL
// ============================================
app.post('/api/auth/foto', autenticar, upload.single('foto'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Nenhuma imagem enviada' });
    }
    const clienteId = req.usuario.clienteId;
    const fotoUrl = await uploadFotoPerfil(req.file.buffer, clienteId);
    await atualizarFotoPerfil(clienteId, fotoUrl);
    res.json({ fotoUrl });
  } catch (err) {
    console.error('Erro no upload da foto:', err);
    res.status(500).json({ message: 'Erro ao enviar a foto' });
  }
});

// ============================================
// ADMIN — LISTAR CLIENTES (painel)
// ============================================
app.get('/api/admin/clientes', autenticar, exigirGestor, async (req, res) => {
  try {
    const clientes = await listarClientes();
    res.json({ data: clientes });
  } catch (err) {
    console.error('[GET /api/admin/clientes]', err);
    res.status(500).json({ message: 'Erro ao listar clientes.' });
  }
});

// ============================================
// ADMIN — EDITAR CLIENTE (nome, telefone, plano, vencimento)
// ============================================
app.put('/api/admin/clientes/:id', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, telefone, servicoContratado, diaVencimento, subscription } = req.body;
    const cliente = await editarCliente(id, { nome, telefone, servicoContratado, diaVencimento, subscription });
    res.json({ message: 'Cliente atualizado.', data: cliente });
  } catch (err) {
    console.error('[PUT /api/admin/clientes/:id]', err);
    res.status(400).json({ message: err.message || 'Erro ao editar cliente.' });
  }
});

// ============================================
// ADMIN — REMOVER CLIENTE
// ============================================
app.delete('/api/admin/clientes/:id', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;
    await removerCliente(id);
    res.json({ message: 'Cliente removido com sucesso.' });
  } catch (err) {
    console.error('[DELETE /api/admin/clientes/:id]', err);
    res.status(400).json({ message: err.message || 'Erro ao remover cliente.' });
  }
});

// ============================================
// ADMIN — ENVIAR ALERTA MANUAL DE VENCIMENTO
// ============================================
app.post('/api/admin/notificar/:clienteId', autenticar, exigirGestor, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const result = await simulateDueNotifications({ customerId: clienteId, modo: 'lote' });
    res.json({ message: 'Notificação enviada.', data: result });
  } catch (err) {
    console.error('[POST /api/admin/notificar/:clienteId]', err);
    res.status(500).json({ message: err.message || 'Erro ao enviar notificação.' });
  }
});

// ============================================
// AUTH — EDITAR MEU PERFIL (cliente editando os próprios dados)
// ============================================
app.put('/api/auth/perfil', autenticar, async (req, res) => {
  try {
    const { nome } = req.body;
    const clienteId = req.usuario.clienteId;
    const cliente = await editarCliente(clienteId, {
      nome: nome ?? null,
      telefone: null,
      servicoContratado: null,
      diaVencimento: null,
      subscription: null,
    });
    res.json({ message: 'Perfil atualizado com sucesso.', data: cliente });
  } catch (err) {
    console.error('[PUT /api/auth/perfil]', err);
    res.status(400).json({ message: err.message || 'Erro ao atualizar perfil.' });
  }
});

// ============================================
// AUTH — TROCAR SENHA
// ============================================
app.put('/api/auth/senha', autenticar, async (req, res) => {
  try {
    const { senhaAtual, novaSenha } = req.body;
    if (!senhaAtual || !novaSenha) {
      return res.status(400).json({ message: 'Senha atual e nova senha são obrigatórias.' });
    }
    if (novaSenha.length < 6) {
      return res.status(400).json({ message: 'A nova senha deve ter no mínimo 6 caracteres.' });
    }
    await trocarSenha(req.usuario.userId, senhaAtual, novaSenha);
    res.json({ message: 'Senha alterada com sucesso.' });
  } catch (err) {
    console.error('[PUT /api/auth/senha]', err);
    res.status(400).json({ message: err.message || 'Erro ao trocar senha.' });
  }
});

// ============================================
// ADMIN — CRIAR NOVA CONTA DE CLIENTE (formulário protegido)
// ============================================
app.get('/api/admin/nova-conta', (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  res.send(`
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Nova Conta — Gateway Imperial</title>
        <style>
          body { font-family: sans-serif; max-width: 480px; margin: 40px auto; padding: 0 16px; }
          label { display: block; margin-top: 12px; font-weight: bold; }
          input { width: 100%; padding: 8px; margin-top: 4px; box-sizing: border-box; }
          button { margin-top: 20px; padding: 10px 20px; background: #4f46e5; color: white; border: none; border-radius: 6px; cursor: pointer; }
        </style>
      </head>
      <body>
        <h2>👑 Criar Nova Conta de Cliente</h2>
        <form method="POST" action="/api/admin/nova-conta?senha=${req.query.senha}">
          <label>Nome do Cliente</label>
          <input name="nome" required />
          <label>Telefone (WhatsApp, só números com DDI)</label>
          <input name="telefone" placeholder="5511999999999" />
          <label>Serviço Contratado</label>
          <input name="servicoContratado" />
          <label>Dia do Vencimento</label>
          <input name="diaVencimento" type="number" min="1" max="31" />
          <label>Email de Login</label>
          <input name="email" type="email" required />
          <label>Senha</label>
          <input name="senha" type="password" required minlength="6" />
          <button type="submit">Criar Conta</button>
        </form>
      </body>
    </html>
  `);
});

app.post('/api/admin/nova-conta', express.urlencoded({ extended: true }), async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    const { nome, telefone, servicoContratado, diaVencimento, email, senha } = req.body;
    if (!nome || !email || !senha) {
      return res.send('<h1>❌ Nome, email e senha são obrigatórios.</h1>');
    }
    const resultado = await criarClienteComUsuario({
      nome, telefone, servicoContratado,
      diaVencimento: diaVencimento ? parseInt(diaVencimento) : null,
      email, senha, subscription: 'ativa',
    });
    res.send(`
      <h1>✅ Conta criada com sucesso!</h1>
      <p><strong>Cliente:</strong> ${resultado.cliente.nome} (ID ${resultado.cliente.id})</p>
      <p><strong>Login:</strong> ${resultado.usuario.email}</p>
      <p><a href="/api/admin/nova-conta?senha=${req.query.senha}">← Criar outra conta</a></p>
    `);
  } catch (error) {
    if (error.message && error.message.includes('unique')) {
      return res.send('<h1>❌ Email já cadastrado.</h1>');
    }
    res.send('<h1>❌ Erro:</h1><p>' + error.message + '</p>');
  }
});

// ============================================
// ROTA TEMPORÁRIA — MIGRATION ROLE (ADMIN/GESTOR)
// ============================================
app.get('/api/migration-role', async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    await pool.query(`
      ALTER TABLE usuarios
      ADD COLUMN IF NOT EXISTS role VARCHAR(20) NOT NULL DEFAULT 'cliente';
    `);
    res.send('<h1>✅ Coluna role adicionada! Todos os usuários existentes ficaram como "cliente".</h1>');
  } catch (error) {
    res.send('<h1>❌ Erro:</h1><p>' + error.message + '</p>');
  }
});

// ============================================
// ROTA TEMPORÁRIA — TORNAR USUÁRIO GESTOR
// ============================================
app.get('/api/migration-tornar-gestor', async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    const { email } = req.query;
    if (!email) {
      return res.send('<h1>❌ Informe ?email=seu@email.com na URL.</h1>');
    }
    const result = await pool.query(
      `UPDATE usuarios SET role = 'gestor' WHERE email = $1 RETURNING id, email, role`,
      [email]
    );
    if (result.rows.length === 0) {
      return res.send('<h1>❌ Email não encontrado.</h1>');
    }
    res.send(`<h1>✅ ${result.rows[0].email} agora é gestor!</h1>`);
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

// ============================================
// ROTA TEMPORÁRIA — SEED TELEFONE
// ============================================
app.get('/api/seed-telefone', async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    await pool.query(`UPDATE clientes SET telefone = '5533974007275' WHERE id = 1;`);
    res.send('<h1>✅ Telefone atualizado!</h1>');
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
// WHATSAPP — VERIFICAÇÃO DO WEBHOOK (Meta chama 1x na configuração)
// ============================================
app.get('/api/whatsapp/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === env.whatsappVerifyToken) {
    console.log('[WhatsApp Webhook] Verificado com sucesso.');
    return res.status(200).send(challenge);
  }

  console.warn('[WhatsApp Webhook] Falha na verificação — token não confere.');
  return res.sendStatus(403);
});

// ============================================
// WHATSAPP — RECEBER STATUS DE ENTREGA E MENSAGENS
// ============================================
app.post('/api/whatsapp/webhook', (req, res) => {
  res.sendStatus(200); // responde rápido, Meta exige isso

  try {
    const value = req.body?.entry?.[0]?.changes?.[0]?.value;

    if (value?.statuses) {
      for (const status of value.statuses) {
        console.log(
          `[WhatsApp Webhook] Mensagem ${status.id} -> status: ${status.status}` +
          (status.errors ? ` | erro: ${JSON.stringify(status.errors)}` : '')
        );
      }
    }

    if (value?.messages) {
      for (const msg of value.messages) {
        console.log(`[WhatsApp Webhook] Mensagem recebida de ${msg.from}: ${msg.text?.body || '(mídia/outro tipo)'}`);
      }
    }
  } catch (err) {
    console.error('[WhatsApp Webhook] Erro ao processar payload:', err);
  }
});

// ============================================
// WHATSAPP — ROTA TEMPORÁRIA DE TESTE (remover depois)
// ============================================
app.get('/api/whatsapp/testar/:telefone', async (req, res) => {
  const resultado = await enviarTesteHelloWorld(req.params.telefone);
  res.json(resultado);
});

// ============================================
// WHATSAPP — REFORÇO MANUAL (botão do gestor)
// ============================================
app.post('/api/whatsapp/reforcar/:cobrancaId', autenticar, exigirGestor, async (req, res) => {
  try {
    const { cobrancaId } = req.params;

    const { rows } = await pool.query(
      `SELECT c.id, c.valor, c.vencimento, c.status, c.checkout_url as "checkoutUrl",
              cl.nome, cl.telefone
       FROM cobrancas c
       JOIN clientes cl ON cl.id = c.cliente_id
       WHERE c.id = $1`,
      [cobrancaId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ erro: 'Cobrança não encontrada.' });
    }

    const cobranca = rows[0];
    const cliente = { nome: cobranca.nome, telefone: cobranca.telefone };

    const resultado =
      cobranca.status === 'ATRASADA'
        ? await notificarCobrancaAtrasada(cliente, cobranca)
        : await notificarVencimentoProximo(cliente, cobranca);

    if (!resultado.success) {
      return res.status(502).json({ erro: 'Falha ao enviar WhatsApp.', detalhe: resultado.error });
    }

    return res.json({ sucesso: true });
  } catch (err) {
    console.error('[WhatsApp] Erro na rota de reforço:', err);
    return res.status(500).json({ erro: 'Erro interno.' });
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
// ROTA TEMPORÁRIA — MIGRATION FASE 1
// ============================================
app.get('/api/migration-fase1', async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS usuarios (
        id SERIAL PRIMARY KEY,
        cliente_id INTEGER REFERENCES clientes(id) ON DELETE CASCADE,
        email VARCHAR(255) UNIQUE NOT NULL,
        senha_hash VARCHAR(255) NOT NULL,
        criado_em TIMESTAMP DEFAULT NOW()
      );

      ALTER TABLE clientes
        ADD COLUMN IF NOT EXISTS dia_vencimento INTEGER,
        ADD COLUMN IF NOT EXISTS servico_contratado VARCHAR(255),
        ADD COLUMN IF NOT EXISTS foto_url TEXT;
    `);
    res.send('<h1>✅ Migration Fase 1 concluída!</h1>');
  } catch (error) {
    res.send('<h1>❌ Erro:</h1><p>' + error.message + '</p>');
  }
});

// ============================================
// ROTA SECRETA (SIMULAÇÃO DE PAGAMENTO)
// ============================================
app.get('/api/forcar-pagamento', async (req, res) => {
  try {
    // Atualiza todas as faturas pendentes para PAID
    const result = await pool.query(
      "UPDATE cobrancas SET status = 'PAID' RETURNING id, status"
    );
    
    res.json({
      message: 'Mágica feita! Faturas atualizadas para PAID.',
      quantidadeAtualizada: result.rowCount
    });
  } catch (err) {
    console.error('[GET /api/forcar-pagamento]', err);
    res.status(500).json({ message: 'Erro ao forçar pagamento.' });
  }
});

// ============================================
// AUTH — REGISTRAR USUÁRIO
// ============================================
app.post('/api/auth/registrar', async (req, res) => {
  try {
    const { clienteId, email, senha } = req.body;

    if (!clienteId || !email || !senha) {
      return res.status(400).json({ message: 'clienteId, email e senha são obrigatórios.' });
    }

    if (senha.length < 6) {
      return res.status(400).json({ message: 'Senha deve ter no mínimo 6 caracteres.' });
    }

    const usuario = await registrarUsuario({ clienteId, email, senha });
    res.status(201).json({ message: 'Usuário registrado com sucesso.', data: usuario });
  } catch (err) {
    console.error('[POST /api/auth/registrar]', err);
    if (err.message.includes('unique')) {
      return res.status(409).json({ message: 'Email já cadastrado.' });
    }
    res.status(500).json({ message: err.message || 'Erro ao registrar usuário.' });
  }
});

// ============================================
// AUTH — LOGIN
// ============================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, senha } = req.body;

    if (!email || !senha) {
      return res.status(400).json({ message: 'Email e senha são obrigatórios.' });
    }

    const resultado = await loginUsuario({ email, senha });
    res.json({ message: 'Login realizado com sucesso.', ...resultado });
  } catch (err) {
    console.error('[POST /api/auth/login]', err);
    res.status(401).json({ message: err.message || 'Erro ao realizar login.' });
  }
});

// ============================================
// AUTH — PERFIL DO USUÁRIO LOGADO
// ============================================
app.get('/api/auth/perfil', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Token não fornecido.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = verificarToken(token);

    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.cliente_id as "clienteId",
              c.nome, c.telefone, c.servico_contratado as "servicoContratado",
              c.dia_vencimento as "diaVencimento", c.foto_url as "fotoUrl"
       FROM usuarios u
       JOIN clientes c ON u.cliente_id = c.id
       WHERE u.id = $1`,
      [decoded.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    res.json({ data: rows[0] });
  } catch (err) {
    console.error('[GET /api/auth/perfil]', err);
    res.status(401).json({ message: 'Token inválido ou expirado.' });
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
