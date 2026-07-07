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

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Muitas tentativas de login. Tente novamente em alguns minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const publicoLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: 'Muitas requisições em pouco tempo. Tente novamente em alguns minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Apenas imagens são permitidas'));
    }
    cb(null, true);
  },
});

async function autenticar(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ erro: 'Token não fornecido.' });
  const token = authHeader.split(' ')[1];
  try {
    req.usuario = await verificarToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ erro: 'Token inválido, expirado ou revogado.' });
  }
}

function exigirGestor(req, res, next) {
  if (req.usuario?.role !== 'gestor') {
    return res.status(403).json({ message: 'Acesso restrito a gestores.' });
  }
  next();
}

// 👉 NOVA FUNÇÃO CENTRALIZADA DE AUDITORIA
async function registrarLog(usuarioId, acao, detalhes) {
  try {
    await pool.query(
      'INSERT INTO logs_auditoria (usuario_id, acao, detalhes) VALUES ($1, $2, $3)',
      [usuarioId, acao, detalhes]
    );
  } catch (err) {
    console.error('[AUDITORIA] Erro ao gravar log:', err);
  }
}

const app = express();
const PORT = env.port || process.env.PORT || 3333;
const FRONTEND_URL = env.frontendUrl || process.env.FRONTEND_URL || 'http://localhost:5173';
const resend = new Resend(process.env.RESEND_API_KEY);

// Mantido o trust proxy que resolveu o problema do Rate Limit!
app.set('trust proxy', 1);

app.use(cors({ origin: FRONTEND_URL }));
app.use(express.json());
iniciarCronCobrancas();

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

app.get('/api/admin/analytics', autenticar, exigirGestor, async (req, res) => {
  try {
    const resultado = await pool.query(`
      SELECT 
        SUM(valor) as total_emitido,
        SUM(CASE WHEN status = 'PAGA' THEN valor ELSE 0 END) as total_recebido
      FROM cobrancas 
      WHERE status != 'CANCELADA' 
        AND date_trunc('month', vencimento) = date_trunc('month', CURRENT_DATE)
    `);

    const totalEmitido = Number(resultado.rows[0].total_emitido) || 0;
    const totalRecebido = Number(resultado.rows[0].total_recebido) || 0;

    const percentualRecebido = totalEmitido > 0 ? Math.round((totalRecebido / totalEmitido) * 100) : 0;
    const taxaInadimplencia = 100 - percentualRecebido;

    return res.json({
      data: { totalEmitido, totalRecebido, percentualRecebido, taxaInadimplencia }
    });
  } catch (err) {
    console.error('[Analytics] Erro ao processar dados:', err);
    return res.status(500).json({ message: 'Erro interno ao calcular métricas financeiras.' });
  }
});

// ============================================
// ADMIN — LISTAR LOGS DE AUDITORIA
// (única definição desta rota — a segunda cópia que existia mais abaixo
// no arquivo foi removida porque era código morto: o Express só usa a
// primeira rota que casa com o caminho, então ela nunca era executada)
// ============================================
app.get('/api/admin/logs', autenticar, exigirGestor, async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT l.id, l.acao, l.detalhes, l.criado_em as "criadoEm", u.email as "usuarioEmail"
      FROM logs_auditoria l
      LEFT JOIN usuarios u ON l.usuario_id = u.id
      ORDER BY l.criado_em DESC
      LIMIT 150
    `);
    res.json({ data: rows });
  } catch (err) {
    console.error('[GET /api/admin/logs]', err);
    res.status(500).json({ message: 'Erro ao buscar logs de auditoria.' });
  }
});

app.post('/api/admin/clientes', autenticar, exigirGestor, async (req, res) => {
  try {
    const { nome, telefone, servicoContratado, diaVencimento, email, senha } = req.body;
    
    if (!nome || !email || !senha) {
      return res.status(400).json({ message: 'Nome, email e senha são obrigatórios.' });
    }
    if (senha.length < 6) {
      return res.status(400).json({ message: 'A senha deve ter no mínimo 6 caracteres.' });
    }

    // Verifica se email já existe ANTES de tentar criar
    const { rows: emailExistente } = await pool.query(
      `SELECT id FROM usuarios WHERE email = $1`,
      [email]
    );
    
    if (emailExistente.length > 0) {
      return res.status(409).json({ message: 'Este email já está cadastrado. Use outro email.' });
    }

    const resultado = await criarClienteComUsuario({
      nome, telefone, servicoContratado,
      diaVencimento: diaVencimento ? parseInt(diaVencimento) : null,
      email, senha, subscription: 'ativa',
    });

    // 👉 AUDITORIA
    await registrarLog(req.usuario.userId, 'CRIAR_CLIENTE', `Criou a conta do cliente "${nome}" (email: ${email}).`);

    res.status(201).json({ message: 'Conta criada com sucesso.', data: resultado });

  } catch (err) {
    console.error('[POST /api/admin/clientes]', err);
    
    // Trata outros erros de DB
    if (err.message?.includes('unique')) {
      return res.status(409).json({ message: 'Email ou dados duplicados.' });
    }
    
    res.status(400).json({ message: err.message || 'Erro ao criar conta.' });
  }
});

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
// ADMIN — EXPORTAR CLIENTES (CSV)
// ============================================
app.get('/api/admin/exportar-clientes', autenticar, exigirGestor, async (req, res) => {
  try {
    const clientes = await listarClientes();
    
    // Cabeçalho do CSV
    let csv = 'Nome,Telefone,Servico,Vencimento,Email,Subscription\n';
    
    // Linhas de dados
    clientes.forEach(c => {
      csv += `"${c.nome}","${c.telefone}","${c.servicoContratado || ''}",${c.diaVencimento || ''},"${c.email || ''}","${c.subscription}"\n`;
    });

    res.header('Content-Type', 'text/csv');
    res.attachment('clientes-gateway.csv');
    res.send(csv);

    // 👉 AUDITORIA
    await registrarLog(req.usuario.userId, 'EXPORTAR_DADOS', 'Gerou um relatório CSV com a lista de clientes.');
  } catch (err) {
    console.error('[GET /api/admin/exportar-clientes]', err);
    res.status(500).json({ message: 'Erro ao exportar clientes.' });
  }
});

app.put('/api/admin/clientes/:id', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;
    const { nome, telefone, servicoContratado, diaVencimento, subscription } = req.body;
    const cliente = await editarCliente(id, { nome, telefone, servicoContratado, diaVencimento, subscription });
    
    // 👉 AUDITORIA
    await registrarLog(req.usuario.userId, 'EDITAR_CLIENTE', `Alterou os dados cadastrais do cliente ID #${id} para Nome: "${nome}"`);

    res.json({ message: 'Cliente atualizado.', data: cliente });
  } catch (err) {
    console.error('[PUT /api/admin/clientes/:id]', err);
    res.status(400).json({ message: err.message || 'Erro ao editar cliente.' });
  }
});

app.delete('/api/admin/clientes/:id', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;
    await removerCliente(id);
    
    // 👉 AUDITORIA
    await registrarLog(req.usuario.userId, 'REMOVER_CLIENTE', `Removeu definitivamente o cliente ID #${id} do sistema.`);

    res.json({ message: 'Cliente removido com sucesso.' });
  } catch (err) {
    console.error('[DELETE /api/admin/clientes/:id]', err);
    res.status(400).json({ message: err.message || 'Erro ao remover cliente.' });
  }
});

app.post('/api/admin/notificar/:clienteId', autenticar, exigirGestor, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const result = await simulateDueNotifications({ customerId: clienteId, modo: 'lote' });
    
    // 👉 AUDITORIA
    await registrarLog(req.usuario.userId, 'NOTIFICAR_WHATSAPP', `Disparou um alerta manual de cobrança para o cliente ID #${clienteId}`);

    res.json({ message: 'Notificação enviada.', data: result });
  } catch (err) {
    console.error('[POST /api/admin/notificar/:clienteId]', err);
    res.status(500).json({ message: err.message || 'Erro ao enviar notificação.' });
  }
});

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
    res.json({ message: 'Perfil updated com sucesso.', data: cliente });
  } catch (err) {
    console.error('[PUT /api/auth/perfil]', err);
    res.status(400).json({ message: err.message || 'Erro ao atualizar perfil.' });
  }
});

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

const mpClient = new MercadoPagoConfig({
  accessToken: env.mercadoPagoAccessToken || process.env.MERCADO_PAGO_ACCESS_TOKEN,
});

app.get('/', (req, res) => {
  res.json({ message: '🚀 Backend Gateway Imperial rodando!' });
});

app.get('/health', async (req, res) => {
  // 👉 Faz uma query real (bem leve) no Postgres, e não só responde "ok"
  // sem tocar no banco. Isso mantém o Neon acordado junto com o Render
  // quando o UptimeRobot (ou qualquer outro monitor) faz ping periódico
  // nessa rota — sem isso, o Render ficava de pé mas o Neon continuava
  // suspendendo por inatividade, e a primeira requisição depois disso
  // sentia lentidão enquanto o banco "acordava".
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'ok', timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('[GET /health] Banco de dados não respondeu:', err);
    res.status(503).json({ status: 'degraded', db: 'erro', timestamp: new Date().toISOString() });
  }
});

app.get('/api/vapid-public-key', (req, res) => {
  const key = env.vapidPublicKey || process.env.VAPID_PUBLIC_KEY;
  res.json({ publicKey: key });
});

app.post('/api/registar-token', publicoLimiter, async (req, res) => {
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

app.post('/api/simular-cron-vencimento', publicoLimiter, async (req, res) => {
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

app.post('/api/gerar-pagamento', publicoLimiter, async (req, res) => {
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

app.post('/api/webhook/mercado-pago', async (req, res) => {
  res.status(200).json({ received: true });

  try {
    const { type, data } = req.body;

    if (type !== 'payment' || !data?.id) {
      return;
    }

    const payment = new Payment(mpClient);
    const paymentInfo = await payment.get({ id: data.id });

    const status = paymentInfo.status;
    const externalReference = paymentInfo.external_reference;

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
        // 👉 AUDITORIA (Lançamento automático do sistema)
        await registrarLog(null, 'LIQUIDACAO_PIX', `Fatura ID #${cobrancaId} liquidada automaticamente via confirmação do Mercado Pago.`);
      }
    } else {
      console.log(`[WEBHOOK MP] Pagamento ${data.id} com status "${status}" — nenhuma alteração feita na cobrança ${cobrancaId}.`);
    }
  } catch (err) {
    console.error('[WEBHOOK MP] Erro ao processar webhook:', err);
  }
});

app.post('/api/forcar-pagamento', autenticar, exigirGestor, async (req, res) => {
  try {
    const { cobrancaId } = req.body;
    if (!cobrancaId) {
      return res.status(400).json({ message: 'Informe o cobrancaId a ser marcado como pago.' });
    }

    const result = await pool.query(
      "UPDATE cobrancas SET status = 'PAGA' WHERE id = $1 AND status IN ('PENDENTE', 'ATRASADA') RETURNING id, status",
      [cobrancaId]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Cobrança não encontrada ou já não estava pendente/atrasada.' });
    }

    // 👉 AUDITORIA
    await registrarLog(req.usuario.userId, 'BAIXA_MANUAL', `Forçou manualmente a baixa da fatura ID #${cobrancaId} para o status PAGA.`);

    res.json({
      message: `Cobrança ${cobrancaId} marcada como PAGA.`,
      quantidadeAtualizada: result.rowCount
    });
  } catch (err) {
    console.error('[POST /api/forcar-pagamento]', err);
    res.status(500).json({ message: 'Erro ao forçar pagamento.' });
  }
});

app.post('/api/auth/registrar', publicoLimiter, async (req, res) => {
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

    res.json({ message: 'Se este email estiver cadastrado, você receberá um link de recuperação em instantes.' });
  } catch (err) {
    console.error('[POST /api/auth/esqueci-senha]', err);
    res.status(500).json({ message: 'Erro ao processar solicitação.' });
  }
});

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
    const decoded = await verificarToken(token);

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

app.use((req, res) => {
  res.status(404).json({ message: `Rota não encontrada: ${req.method} ${req.path}` });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend rodando na porta ${PORT}`);
  console.log(`📌 CORS: ${FRONTEND_URL}`);
});

export default app;
