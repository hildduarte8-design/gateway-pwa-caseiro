import { registrarUsuario, loginUsuario, verificarToken, atualizarFotoPerfil, trocarSenha, criarClienteComUsuario, listarClientes, editarCliente, removerCliente, gerarTokenRecuperacao, redefinirSenhaComToken } from './services/authService.js';
import { Resend } from 'resend';
import { uploadFotoPerfil } from './services/uploadService.js';
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './db.js';
import { saveSubscription, simulateDueNotifications } from './services/pushService.js';
import { env } from './config/env.js';
import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';
import { iniciarCronCobrancas } from './services/cronService.js';
import multer from 'multer';
import rateLimit from 'express-rate-limit';

// Limita tentativas de login: no máximo 10 por IP a cada 15 minutos
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Muitas tentativas de login. Tente novamente em alguns minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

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
const resend = new Resend(process.env.RESEND_API_KEY);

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
// ADMIN — CRIAR NOVA CONTA (autenticado, via painel)
// ============================================
app.post('/api/admin/clientes', autenticar, exigirGestor, async (req, res) => {
  try {
    const { nome, telefone, servicoContratado, diaVencimento, email, senha } = req.body;
    if (!nome || !email || !senha) {
      return res.status(400).json({ message: 'Nome, email e senha são obrigatórios.' });
    }
    if (senha.length < 6) {
      return res.status(400).json({ message: 'A senha deve ter no mínimo 6 caracteres.' });
    }
    const resultado = await criarClienteComUsuario({
      nome, telefone, servicoContratado,
      diaVencimento: diaVencimento ? parseInt(diaVencimento) : null,
      email, senha, subscription: 'ativa',
    });
    res.status(201).json({ message: 'Conta criada com sucesso.', data: resultado });
  } catch (err) {
    console.error('[POST /api/admin/clientes]', err);
    if (err.message && err.message.includes('unique')) {
      return res.status(409).json({ message: 'Email já cadastrado.' });
    }
    res.status(400).json({ message: err.message || 'Erro ao criar conta.' });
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
// ROTA TEMPORÁRIA — MIGRATION RECUPERAÇÃO DE SENHA
// ============================================
app.get('/api/migration-reset-senha', async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    await pool.query(`
      ALTER TABLE usuarios
      ADD COLUMN IF NOT EXISTS reset_token VARCHAR(255),
      ADD COLUMN IF NOT EXISTS reset_token_expira TIMESTAMP;
    `);
    res.send('<h1>✅ Colunas de recuperação de senha adicionadas!</h1>');
  } catch (error) {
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
// 👉 SEGURANÇA: rota agora exige login (autenticar) e só libera os dados
//    se o token pertencer ao próprio cliente ou a um gestor. Antes disso,
//    qualquer pessoa sem login conseguia ver as cobranças de qualquer
//    cliente só trocando o número na URL (IDOR).
// ============================================
app.get('/api/cobrancas/:customerId', autenticar, async (req, res) => {
  try {
    const { customerId } = req.params;
    if (!customerId || !/^\d+$/.test(customerId)) {
      return res.status(400).json({ message: 'ID de cliente inválido.' });
    }

    const ehDonoDaConta = String(req.usuario.clienteId) === String(customerId);
    const ehGestor = req.usuario.role === 'gestor';

    if (!ehDonoDaConta && !ehGestor) {
      return res.status(403).json({ message: 'Você não tem permissão para ver essas cobranças.' });
    }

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
// 5. WEBHOOK MERCADO PAGO — BAIXA AUTOMÁTICA
// ============================================
app.post('/api/webhook/mercado-pago', async (req, res) => {
  // Responde rápido: o Mercado Pago exige resposta em poucos segundos,
  // senão ele reenvia o mesmo evento várias vezes.
  res.status(200).json({ received: true });

  try {
    const { type, data } = req.body;

    if (type !== 'payment' || !data?.id) {
      return; // Ignora outros tipos de evento (ex: merchant_order)
    }

    // Busca os detalhes reais do pagamento direto na API do Mercado Pago
    // (o corpo do webhook em si só traz o ID, não confiamos em mais nada dele)
    const payment = new Payment(mpClient);
    const paymentInfo = await payment.get({ id: data.id });

    const status = paymentInfo.status; // 'approved', 'pending', 'rejected', 'cancelled', etc.
    const externalReference = paymentInfo.external_reference; // formato: "clienteId-cobrancaId"

    if (!externalReference) {
      console.warn(`[WEBHOOK MP] Pagamento ${data.id} sem external_reference — ignorado.`);
      return;
    }

    const partes = externalReference.split('-');
    const cobrancaId = partes[partes.length - 1];

    if (status === 'approved') {
      const resultado = await pool.query(
        `UPDATE cobrancas SET status = 'PAGA' WHERE id = $1 AND status != 'PAGA' RETURNING id`,
        [cobrancaId]
      );
      if (resultado.rowCount > 0) {
        console.log(`[WEBHOOK MP] ✅ Cobrança ${cobrancaId} marcada como PAGA (pagamento ${data.id}).`);
      }
    } else {
      console.log(`[WEBHOOK MP] Pagamento ${data.id} com status "${status}" — nenhuma alteração feita na cobrança ${cobrancaId}.`);
    }
  } catch (err) {
    console.error('[WEBHOOK MP] Erro ao processar webhook:', err);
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
// ROTA SECRETA (SIMULAÇÃO DE PAGAMENTO) — uso interno de testes apenas
// ============================================
app.get('/api/forcar-pagamento', async (req, res) => {
  if (req.query.senha !== process.env.SETUP_SECRET) {
    return res.status(403).send('<h1>🚫 Acesso negado.</h1>');
  }
  try {
    // Atualiza apenas faturas pendentes/atrasadas para PAGA (não mexe em já pagas/canceladas)
    const result = await pool.query(
      "UPDATE cobrancas SET status = 'PAGA' WHERE status IN ('PENDENTE', 'ATRASADA') RETURNING id, status"
    );

    res.json({
      message: 'Faturas atualizadas para PAGA.',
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
app.post('/api/auth/login', loginLimiter, async (req, res) => {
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
// AUTH — ESQUECI MINHA SENHA (solicita link por email)
// ============================================
app.post('/api/auth/esqueci-senha', loginLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email é obrigatório.' });
    }

    const resultado = await gerarTokenRecuperacao(email);

    if (resultado) {
      const linkReset = `${FRONTEND_URL}?resetToken=${resultado.token}`;
      try {
        await resend.emails.send({
          from: 'Gateway Imperial <onboarding@resend.dev>',
          to: resultado.email,
          subject: 'Redefinir sua senha — Gateway Imperial',
          html: `
            <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
              <h2>👑 Gateway Imperial</h2>
              <p>Você solicitou a redefinição da sua senha.</p>
              <p><a href="${linkReset}" style="display:inline-block;background:#4f46e5;color:#fff;padding:10px 20px;border-radius:6px;text-decoration:none;">Criar nova senha</a></p>
              <p style="color:#666;font-size:13px;">Este link expira em 1 hora. Se você não solicitou essa alteração, pode ignorar este email com segurança.</p>
            </div>
          `,
        });
      } catch (emailErr) {
        console.error('[POST /api/auth/esqueci-senha] Erro ao enviar email:', emailErr);
      }
    }

    // Sempre responde com a mesma mensagem, exista o email ou não
    // (evita que alguém descubra quais emails estão cadastrados)
    res.json({ message: 'Se este email estiver cadastrado, você receberá um link de recuperação em instantes.' });
  } catch (err) {
    console.error('[POST /api/auth/esqueci-senha]', err);
    res.status(500).json({ message: 'Erro ao processar solicitação.' });
  }
});

// ============================================
// AUTH — REDEFINIR SENHA (com token do email)
// ============================================
app.post('/api/auth/redefinir-senha', async (req, res) => {
  try {
    const { token, novaSenha } = req.body;
    if (!token || !novaSenha) {
      return res.status(400).json({ message: 'Token e nova senha são obrigatórios.' });
    }
    if (novaSenha.length < 6) {
      return res.status(400).json({ message: 'A senha deve ter no mínimo 6 caracteres.' });
    }
    await redefinirSenhaComToken(token, novaSenha);
    res.json({ message: 'Senha redefinida com sucesso. Já pode fazer login.' });
  } catch (err) {
    console.error('[POST /api/auth/redefinir-senha]', err);
    res.status(400).json({ message: err.message || 'Erro ao redefinir senha.' });
  }
});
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
