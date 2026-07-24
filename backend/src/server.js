import { obterDadosWhatsAppCobranca } from './controllers/cobrancaController.js';
import { z } from 'zod';
import { criarClienteSchema } from './validations/clienteSchema.js';
import { fileTypeFromBuffer } from 'file-type';
import { getPaymentAdapter } from './services/payment/paymentFactory.js';
import { AsaasAdapter } from './services/payment/AsaasAdapter.js';
import helmet from 'helmet';
import { registrarUsuario, loginUsuario, verificarToken, atualizarFotoPerfil, trocarSenha, definirSenhaComToken, criarClienteComUsuario, listarClientes, editarCliente, removerCliente, reativarCliente, reativarComNovaData, gerarTokenRecuperacao, redefinirSenhaComToken, expurgarCliente } from './services/authService.js';
import { uploadFotoPerfil } from './services/uploadService.js';
import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import { pool } from './db.js';
import { saveSubscription, simulateDueNotifications } from './services/pushService.js';
import { env } from './config/env.js';
import { iniciarCronCobrancas } from './services/cronService.js';
import multer from 'multer';
import rateLimit from 'express-rate-limit';
import pg from 'pg';
import crypto from 'crypto';
import { addDays } from 'date-fns';
import { Resend } from 'resend';

const { registrarLog } = require('./services/logService');
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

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

// 👉 FUNÇÃO CENTRALIZADA DE AUDITORIA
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

// 👑 WHITE-LABEL: Configuração dinâmica de nome e remetente para o motor do sistema
const NOMINAL_APP_NAME = process.env.APP_NAME || 'Gateway Imperial';
const SENDER_EMAIL_DISPLAY = `${NOMINAL_APP_NAME} <onboarding@resend.dev>`;

const resend = new Resend(process.env.RESEND_API_KEY);

app.set('trust proxy', 1);

app.use(helmet());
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

    const tipoReal = await fileTypeFromBuffer(req.file.buffer);

    if (!tipoReal || !tipoReal.mime.startsWith('image/')) {
      return res.status(400).json({
        message: 'Formato inválido ou arquivo malicioso detectado. Envie apenas imagens reais.'
      });
    }

    const clienteId = req.usuario.clienteId;
    const extensaoSegura = tipoReal.ext;
    const fotoUrl = await uploadFotoPerfil(req.file.buffer, clienteId, extensaoSegura);

    await atualizarFotoPerfil(clienteId, fotoUrl);
    res.json({ fotoUrl });
  } catch (err) {
    console.error('Erro no upload da foto:', err);
    res.status(500).json({ message: 'Erro ao enviar a foto' });
  }
});

// ============================================
// ADMIN — MINI-ANALYTICS
// ============================================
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

// Montar a mensagem de disparo manual via WhatsApp.
app.get('/api/admin/cobranca/:cobrancaId/whatsapp',
  autenticar,
  exigirGestor,
  obterDadosWhatsAppCobranca
);

// ============================================
// ADMIN — LISTAR LOGS DE AUDITORIA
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

// ============================================
// ADMIN — CRIAR NOVA CONTA (autenticado, via painel) — COM AUDITORIA
// Agora aceita cpfCnpj + valorMensalidade para criar assinatura no Asaas.
// ============================================
app.post('/api/admin/clientes', autenticar, exigirGestor, async (req, res) => {
  try {
    const dadosValidados = criarClienteSchema.parse(req.body);
    const { nome, telefone, servicoContratado, diaVencimento, email, cpfCnpj, valorMensalidade } = dadosValidados;

    const resultado = await criarClienteComUsuario({
      nome, telefone, servicoContratado, diaVencimento,
      email, subscription: 'ativa', cpfCnpj, valorMensalidade,
    });

    // Gera o token de uso único pro link de "primeiro acesso"
    const tokenAcesso = crypto.randomBytes(32).toString('hex');
    const expiraEm = addDays(new Date(), 2); // 2 dias de validade
    await pool.query(
      `INSERT INTO invite_tokens (token, cliente_id, usuario_id, email, expira_em, criado_por_gestor_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [tokenAcesso, resultado.cliente.id, resultado.usuario.id, email, expiraEm, req.usuario.userId]
    );

    await registrarLog(req.usuario.userId, 'CRIAR_CLIENTE', `Criou a conta do cliente "${nome}" (email: ${email}).`);

    res.status(201).json({ message: 'Conta criada com sucesso.', data: { ...resultado, tokenAcesso } });
  } catch (err) {
    console.error('[POST /api/admin/clientes]', err);
    if (err.name === 'ZodError') {
      return res.status(400).json({ message: 'Dados inválidos.', erros: err.flatten().fieldErrors });
    }
    if (err.code === '23505') {
      return res.status(409).json({ message: 'Este email já está cadastrado no sistema.' });
    }
    res.status(500).json({ message: 'Erro ao criar conta.' });
  }
});

// ============================================
// ADMIN — REATIVA ACESSO PARA CRIAR NOVA CONTA — COM AUDITORIA
// ============================================
app.post('/api/admin/clientes/:id/reenviar-acesso', autenticar, exigirGestor, async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id, 10);

    if (!clienteId || isNaN(clienteId)) {
      return res.status(400).json({ message: 'ID do cliente inválido.' });
    }

    // 1. Busca o cliente e seu usuario_id
    const resultadoCliente = await pool.query(
      'SELECT id, usuario_id, nome, email FROM clientes WHERE id = $1',
      [clienteId]
    );

    if (resultadoCliente.rows.length === 0) {
      return res.status(404).json({ message: 'Cliente não encontrado.' });
    }

    const cliente = resultadoCliente.rows[0];
    const usuarioId = cliente.usuario_id;

    // 2. Verifica status - só reenviar se ainda está aguardando primeira senha
    const resultadoUsuario = await pool.query(
      'SELECT status FROM usuarios WHERE id = $1',
      [usuarioId]
    );

    if (resultadoUsuario.rows.length === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    const usuario = resultadoUsuario.rows[0];

    if (usuario.status !== 'aguardando_primeira_senha') {
      return res.status(409).json({
        message: 'Este cliente já criou sua senha e realizou login. Não é possível reenviar o link de acesso.',
      });
    }

    // 3. Apaga o token antigo
    await pool.query(
      'DELETE FROM invite_tokens WHERE usuario_id = $1',
      [usuarioId]
    );

    // 4. Gera novo token com 24h de validade (metade dos 2 dias originais)
    const tokenAcesso = crypto.randomBytes(32).toString('hex');
    const expiraEm = addHours(new Date(), 24);

    await pool.query(
      `INSERT INTO invite_tokens (token, cliente_id, usuario_id, email, expira_em, criado_por_gestor_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [tokenAcesso, clienteId, usuarioId, cliente.email, expiraEm, req.usuario.userId]
    );

    // 5. Registra auditoria
    await registrarLog(
      req.usuario.userId,
      'REENVIAR_TOKEN_ACESSO',
      `Reenviou link de primeiro acesso para o cliente "${cliente.nome}" (email: ${cliente.email}).`
    );

    // 6. Retorna o novo token
    res.status(200).json({
      message: 'Link de acesso reenviado com sucesso.',
      data: {
        tokenAcesso,
        expiraEm,
      },
    });
  } catch (err) {
    console.error('[POST /api/admin/clientes/:id/reenviar-acesso]', err);
    res.status(500).json({ message: 'Erro ao reenviar link de acesso.' });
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
// ADMIN — LISTAR CLIENTES DESATIVADOS (painel)
// ============================================
app.get('/api/admin/clientes-desativados', autenticar, exigirGestor, async (req, res) => {
  try {
    const todos = await listarClientes(true); // true = incluir desativados
    const desativados = todos.filter(c => c.deletadoEm !== null);
    res.json({ data: desativados });
  } catch (err) {
    console.error('[GET /api/admin/clientes-desativados]', err);
    res.status(500).json({ message: 'Erro ao listar clientes desativados.' });
  }
});

// ============================================
// ADMIN — EXPORTAR CLIENTES (CSV) — COM AUDITORIA
// ============================================
app.get('/api/admin/exportar-clientes', autenticar, exigirGestor, async (req, res) => {
  try {
    const clientes = await listarClientes();

    let csv = 'Nome,Telefone,Servico,Vencimento,Email,Subscription\n';
    clientes.forEach(c => {
      csv += `"${c.nome}","${c.telefone}","${c.servicoContratado || ''}",${c.diaVencimento || ''},"${c.email || ''}","${c.subscription}"\n`;
    });

    res.header('Content-Type', 'text/csv');
    res.attachment('clientes-gateway.csv');
    res.send(csv);

    await registrarLog(req.usuario.userId, 'EXPORTAR_DADOS', 'Gerou um relatório CSV com a lista de clientes.');
  } catch (err) {
    console.error('[GET /api/admin/exportar-clientes]', err);
    res.status(500).json({ message: 'Erro ao exportar clientes.' });
  }
});

// ============================================
// ADMIN — EDITAR CLIENTE — COM AUDITORIA
// ============================================
app.put('/api/admin/clientes/:id', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;

    const editarClienteSchema = z.object({
      nome: z.string().min(3, "O nome deve ter pelo menos 3 caracteres.").max(100, "O nome é muito longo.").optional(),
      telefone: z.string().max(20, "Telefone muito longo.").optional(),
      servicoContratado: z.string().max(100).optional(),
      diaVencimento: z.coerce.number().int().min(1).max(28, "Use um dia entre 1 e 28.").optional(),
      subscription: z.string().optional(),
      cpfCnpj: z.string()
                .transform((v) => v.replace(/\D/g, ''))
                .refine((v) => v.length === 11 || v.length === 14, "CPF deve ter 11 dígitos ou CNPJ 14 dígitos.")
                .optional(),
      valorMensalidade: z.coerce.number().positive("O valor deve ser maior que zero.").max(100000).optional(),
    }).strict();

    const dadosValidados = editarClienteSchema.parse(req.body);
    const { nome, telefone, servicoContratado, diaVencimento, subscription, cpfCnpj, valorMensalidade } = dadosValidados;

    const cliente = await editarCliente(id, { nome, telefone, servicoContratado, diaVencimento, subscription, cpfCnpj, valorMensalidade });

    await registrarLog(req.usuario.userId, 'EDITAR_CLIENTE', `Alterou os dados cadastrais do cliente ID #${id} para Nome: "${nome}"`);

    res.json({ message: 'Cliente atualizado com sucesso.', data: cliente });
  } catch (err) {
    console.error('[PUT /api/admin/clientes/:id]', err);

    if (err.name === 'ZodError') {
      return res.status(400).json({
        message: 'Dados inválidos.',
        erros: err.flatten().fieldErrors
      });
    }

    res.status(500).json({ message: 'Erro ao editar cliente.' });
  }
});

// ============================================
// ADMIN — REMOVER CLIENTE — COM AUDITORIA
// ============================================
app.delete('/api/admin/clientes/:id', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;
    await removerCliente(id);

    await registrarLog(req.usuario.userId, 'REMOVER_CLIENTE', `Removeu definitivamente o cliente ID #${id} do sistema.`);

    res.json({ message: 'Cliente removido com sucesso.' });
  } catch (err) {
    console.error('[DELETE /api/admin/clientes/:id]', err);
    res.status(500).json({ message: 'Erro ao remover cliente.' });
  }
});

// ============================================
// ADMIN — EXPURGAR CLIENTE (LGPD - PURGE) — COM AUDITORIA
// ============================================
app.delete('/api/admin/clientes/:id/purge', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;
    await expurgarCliente(id);

    await registrarLog(
      req.usuario.userId, 
      'EXCLUSAO_CLIENTE_LGPD',
      `Executou o expurgo (Direito ao Esquecimento) do cliente ID #${id} em conformidade com a LGPD.`
    );

    res.json({ message: 'Cliente excluído permanentemente com sucesso.' });
  } catch (err) {
    console.error('[DELETE /api/admin/clientes/:id/purge]', err);
    res.status(500).json({ message: err.message || 'Erro ao excluir dados do cliente.' });
  }
});

// ================================================================
// PUT /api/admin/clientes/:id/reativar-assinatura
// Reativa um cliente desativado com novo dia de vencimento
// ================================================================
app.put(
  '/api/admin/clientes/:id/reativar-assinatura',
  autenticar,
  exigirGestor,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { diaVencimento } = req.body;

      // Validação
      if (!diaVencimento || diaVencimento < 1 || diaVencimento > 28) {
        return res.status(400).json({
          erro: 'Dia de vencimento inválido. Deve estar entre 1 e 28.',
          message: 'Dia de vencimento inválido. Deve estar entre 1 e 28.',
        });
      }

      // Chama a função de serviço
      const clienteAtualizado = await reativarComNovaData(Number(id), Number(diaVencimento));

      // Registra auditoria
      await registrarLog(
        req.usuario.userId,
        'REATIVAR_CLIENTE_COM_NOVO_DIA',
        `Cliente #${id} (${clienteAtualizado.nome}) reativado com novo dia: ${diaVencimento}`
      );

      return res.json({
        data: clienteAtualizado,
        message: `Cliente "${clienteAtualizado.nome}" reativado com sucesso! Novo dia de vencimento: ${diaVencimento}`,
      });
    } catch (erro) {
      console.error('[PUT /api/admin/clientes/:id/reativar-assinatura]', erro.message);
      return res.status(400).json({ erro: erro.message, message: erro.message });
    }
  }
);

// ============================================
// ADMIN — REATIVAR CLIENTE — COM AUDITORIA
// ============================================
app.put('/api/admin/clientes/:id/reativar', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;
    const cliente = await reativarCliente(id);

    await registrarLog(req.usuario.userId, 'REATIVAR_CLIENTE', `Reativou o cliente "${cliente.nome}" (ID #${id}).`);

    res.json({ message: 'Cliente reativado com sucesso.', data: cliente });
  } catch (err) {
    console.error('[PUT /api/admin/clientes/:id/reativar]', err);
    res.status(500).json({ message: 'Erro ao reativar cliente.' });
  }
});

// ============================================
// ADMIN — REENVIAR TOKEN AO CLIENTE — COM AUDITORIA
// ============================================
app.post('/api/admin/clientes/:id/reenviar-acesso', autenticar, exigirGestor, async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id, 10);

    if (!clienteId || isNaN(clienteId)) {
      return res.status(400).json({ message: 'ID do cliente inválido.' });
    }

    // 1. Busca o cliente e seu usuario_id
    const resultadoCliente = await pool.query(
      'SELECT id, usuario_id, nome, email FROM clientes WHERE id = $1',
      [clienteId]
    );

    if (resultadoCliente.rows.length === 0) {
      return res.status(404).json({ message: 'Cliente não encontrado.' });
    }

    const cliente = resultadoCliente.rows[0];
    const usuarioId = cliente.usuario_id;

    // 2. Verifica status - só reenviar se ainda está aguardando primeira senha
    const resultadoUsuario = await pool.query(
      'SELECT status FROM usuarios WHERE id = $1',
      [usuarioId]
    );

    if (resultadoUsuario.rows.length === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    const usuario = resultadoUsuario.rows[0];

    if (usuario.status !== 'aguardando_primeira_senha') {
      return res.status(409).json({
        message: 'Este cliente já criou sua senha e realizou login. Não é possível reenviar o link de acesso.',
      });
    }

    // 3. Apaga o token antigo
    await pool.query(
      'DELETE FROM invite_tokens WHERE usuario_id = $1',
      [usuarioId]
    );

    // 4. Gera novo token com 24h de validade (metade dos 2 dias originais)
    const tokenAcesso = crypto.randomBytes(32).toString('hex');
    const expiraEm = addHours(new Date(), 24);

    await pool.query(
      `INSERT INTO invite_tokens (token, cliente_id, usuario_id, email, expira_em, criado_por_gestor_id)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [tokenAcesso, clienteId, usuarioId, cliente.email, expiraEm, req.usuario.userId]
    );

    // 5. Registra auditoria
    await registrarLog(
      req.usuario.userId,
      'REENVIAR_TOKEN_ACESSO',
      `Reenviou link de primeiro acesso para o cliente "${cliente.nome}" (email: ${cliente.email}).`
    );

    // 6. Retorna o novo token
    res.status(200).json({
      message: 'Link de acesso reenviado com sucesso.',
      data: {
        tokenAcesso,
        expiraEm,
      },
    });
  } catch (err) {
    console.error('[POST /api/admin/clientes/:id/reenviar-acesso]', err);
    res.status(500).json({ message: 'Erro ao reenviar link de acesso.' });
  }
});

// ============================================
// ADMIN — ENVIAR ALERTA MANUAL DE VENCIMENTO — COM AUDITORIA
// ============================================
app.post('/api/admin/notificar/:clienteId', autenticar, exigirGestor, async (req, res) => {
  try {
    const { clienteId } = req.params;
    const result = await simulateDueNotifications({ customerId: clienteId, modo: 'lote' });

    await registrarLog(req.usuario.userId, 'NOTIFICAR_WHATSAPP', `Disparou um alerta manual de cobrança para o cliente ID #${clienteId}`);

    res.json({ message: 'Notificação enviada.', data: result });
  } catch (err) {
    console.error('[POST /api/admin/notificar/:clienteId]', err);
    res.status(500).json({ message: 'Erro ao enviar notificação.' });
  }
});

// ============================================
// AUTH — EDITAR MEU PERFIL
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
    res.json({ message: 'Perfil updated com sucesso.', data: cliente });
  } catch (err) {
    console.error('[PUT /api/auth/perfil]', err);
    res.status(500).json({ message: 'Erro ao atualizar perfil.' });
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
    res.status(500).json({ message: 'Erro ao trocar senha.' });
  }
});

// ============================================
// SAÚDE
// ============================================
app.get('/', (req, res) => {
  res.json({ message: `🚀 Backend ${NOMINAL_APP_NAME} rodando!` });
});

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'ok', timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('[GET /health] Banco de dados não respondeu:', err);
    res.status(503).json({ status: 'degraded', db: 'erro', timestamp: new Date().toISOString() });
  }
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
    res.status(500).json({ message: 'Erro ao registar token.' });
  }
});

// ============================================
// 2. SIMULAR NOTIFICAÇÕES DE VENCIMENTO
// ============================================
app.post('/api/simular-cron-vencimento', autenticar, exigirGestor, async (req, res) => {
  try {
    const { customerId, cobrancaId, modo = 'lote' } = req.body;
    const result = await simulateDueNotifications({ customerId, cobrancaId, modo });

    await registrarLog(req.usuario.userId, 'SIMULAR_CRON', `Disparou simulação de notificações de vencimento (modo: ${modo}).`);

    res.json({
      message: `Notificações simuladas. Enviadas: ${result.enviados}/${result.totalSelecionados}`,
      data: result,
    });
  } catch (err) {
    console.error('[POST /api/simular-cron-vencimento]', err);
    res.status(500).json({ message: 'Erro ao simular notificações.' });
  }
});

// ============================================
// 3. BUSCAR COBRANÇAS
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
    res.status(500).json({ message: 'Erro ao buscar cobranças.' });
  }
});

// ============================================
// 4. GERAR CHECKOUT - BLINDADO CONTRA FRAUDE
// ============================================
app.post('/api/gerar-pagamento', autenticar, async (req, res) => {
  try {
    const { customerId, cobrancaId } = req.body;

    if (!customerId || !cobrancaId) {
      return res.status(400).json({ message: 'customerId e cobrancaId são obrigatórios.' });
    }

    const ehDonoDaConta = String(req.usuario.clienteId) === String(customerId);
    const ehGestor = req.usuario.role === 'gestor';

    if (!ehDonoDaConta && !ehGestor) {
      return res.status(403).json({ message: 'Você não tem permissão para gerar pagamento para esse cliente.' });
    }

    const { rows } = await pool.query(
      `SELECT valor, descricao FROM cobrancas WHERE id = $1 AND cliente_id = $2`,
      [cobrancaId, customerId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Cobrança não encontrada ou não pertence a este cliente.' });
    }

    const valorSeguro = rows[0].valor;
    const descricaoSegura = rows[0].descricao;

    const adapter = getPaymentAdapter();
    const result = await adapter.createCheckout({
      customerId,
      cobrancaId,
      valor: valorSeguro,
      descricao: descricaoSegura,
      frontendUrl: FRONTEND_URL
    });

    res.json({
      message: 'Checkout criado com sucesso.',
      checkoutUrl: result.checkoutUrl,
      preferenceId: result.preferenceId,
      provider: result.provider
    });
  } catch (err) {
    console.error('[POST /api/gerar-pagamento]', err);
    res.status(500).json({ message: 'Erro ao gerar pagamento.' });
  }
});

// ============================================
// 5. WEBHOOK MERCADO PAGO (fábrica de pagamentos genérica)
// ============================================
app.post('/api/webhook/mercado-pago', async (req, res) => {
  try {
    const adapter = getPaymentAdapter();
    const result = await adapter.processWebhook(req.body, req.headers);

    if (!result.success) {
      return res.status(401).json({ erro: result.message });
    }

    res.status(200).json({ received: true });

    if (result.status === 'PAGA' && result.cobrancaId) {
      await registrarLog(
        null,
        'LIQUIDACAO_PIX',
        `Fatura ID #${result.cobrancaId} liquidada automaticamente via webhook (${result.provider}).`
      );
    }

  } catch (error) {
    console.error('[ERRO NO WEBHOOK]', error);
    if (!res.headersSent) {
      res.status(500).json({ erro: 'Erro interno no webhook.' });
    }
  }
});

// ============================================
// 5B. WEBHOOK ASAAS — eventos de ASSINATURA (novas cobranças recorrentes)
// Configure esta URL no painel do Asaas: /api/webhook/asaas
// Eventos a marcar: PAYMENT_CREATED, PAYMENT_CONFIRMED, PAYMENT_RECEIVED
// ============================================
app.post('/api/webhook/asaas', async (req, res) => {
  try {
    // 👉 Valida que a requisição realmente veio do Asaas
    const tokenRecebido = req.headers['asaas-access-token'];
    if (tokenRecebido !== process.env.ASAAS_WEBHOOK_TOKEN) {
      console.warn('[Webhook Asaas] Token inválido ou ausente.');
      return res.status(401).json({ erro: 'Token de webhook inválido.' });
    }

    const adapter = new AsaasAdapter(process.env.ASAAS_API_KEY);
    const result = await adapter.processSubscriptionWebhook(req.body);
    res.status(200).json({ received: true, ...result });
  } catch (err) {
    console.error('[POST /api/webhook/asaas]', err);
    res.status(500).json({ erro: 'Erro ao processar webhook do Asaas.' });
  }
});

// ============================================
// ROTA DE TESTES — FORÇAR PAGAMENTO DE UMA COBRANÇA ESPECÍFICA — COM AUDITORIA
// ============================================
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

// ============================================
// AUTH — REGISTRAR USUÁRIO ( SISTEMA DE CONVITES )
// ============================================

// 1. GESTOR ENVIA CONVITE
app.post('/api/admin/clientes/:clienteId/enviar-invite', autenticar, async (req, res) => {
  try {
    if (req.usuario.role !== 'gestor') {
      return res.status(403).json({ erro: 'Apenas gestores podem enviar invites' });
    }

    const { clienteId } = req.params;
    const { email } = req.body;

    if (!email || !clienteId) {
      return res.status(400).json({ erro: 'email e clienteId obrigatórios' });
    }

    const clienteCheck = await pool.query('SELECT id FROM clientes WHERE id = $1', [clienteId]);
    if (clienteCheck.rows.length === 0) return res.status(404).json({ erro: 'Cliente não encontrado' });

    const inviteToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = addDays(new Date(), 7);

    await pool.query(
      `INSERT INTO invite_tokens (token, cliente_id, email, expira_em, criado_por_gestor_id)
       VALUES ($1, $2, $3, $4, $5)`,
      [inviteToken, clienteId, email, expiresAt, req.usuario.id]
    );

    const inviteLink = `${process.env.FRONTEND_URL}/aceitar-convite?token=${inviteToken}`;

    await resend.emails.send({
      from: SENDER_EMAIL_DISPLAY,
      to: email,
      subject: `Você foi convidado para usar o ${NOMINAL_APP_NAME}`,
      html: `<p>Clique no link abaixo para criar sua conta:</p><p><a href="${inviteLink}">${inviteLink}</a></p><p>Este link expira em 7 dias.</p>`,
    });

    res.json({ mensagem: 'Invite enviado com sucesso' });
  } catch (err) {
    console.error('Erro ao enviar invite:', err.message);
    res.status(500).json({ erro: 'Erro ao enviar invite' });
  }
});

// 2. CLIENTE ACEITA CONVITE
app.post('/api/auth/registrar-com-invite', async (req, res) => {
  try {
    const { token, email, senha } = req.body;

    if (!token || !email || !senha) return res.status(400).json({ erro: 'Dados incompletos' });

    const inviteResult = await pool.query(
      `SELECT id, cliente_id, email, expira_em, usado FROM invite_tokens WHERE token = $1`, [token]
    );

    if (inviteResult.rows.length === 0) return res.status(400).json({ erro: 'Token inválido' });

    const invite = inviteResult.rows[0];
    if (invite.usado) return res.status(400).json({ erro: 'Invite já utilizado' });
    if (new Date() > new Date(invite.expira_em)) return res.status(400).json({ erro: 'Invite expirado' });
    if (email !== invite.email) return res.status(400).json({ erro: 'Email não corresponde' });

    await registrarUsuario({ clienteId: invite.cliente_id, email, senha });

    await pool.query(`UPDATE invite_tokens SET usado = TRUE, usado_em = NOW() WHERE id = $1`, [invite.id]);

    res.json({ mensagem: 'Conta criada com sucesso' });
  } catch (err) {
    console.error('Erro ao registrar via invite:', err.message);
    res.status(500).json({ erro: 'Erro interno ao registrar' });
  }
});

// 3. ADMIN LISTA E REVOGA
app.get('/api/admin/clientes/:clienteId/invites', autenticar, async (req, res) => {
  try {
    if (req.usuario.role !== 'gestor') return res.status(403).json({ erro: 'Acesso negado' });
    const { clienteId } = req.params;
    const result = await pool.query(
      `SELECT id, email, criado_em, expira_em, usado FROM invite_tokens WHERE cliente_id = $1 ORDER BY criado_em DESC`, [clienteId]
    );
    res.json({ invites: result.rows });
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao listar' });
  }
});

app.delete('/api/admin/invites/:inviteId', autenticar, async (req, res) => {
  try {
    if (req.usuario.role !== 'gestor') return res.status(403).json({ erro: 'Acesso negado' });
    await pool.query('DELETE FROM invite_tokens WHERE id = $1', [req.params.inviteId]);
    res.json({ mensagem: 'Invite revogado' });
  } catch (err) {
    res.status(500).json({ erro: 'Erro ao revogar' });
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
// AUTH — ESQUECI MINHA SENHA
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
          from: SENDER_EMAIL_DISPLAY,
          to: resultado.email,
          subject: `Redefinir sua senha — ${NOMINAL_APP_NAME}`,
          html: `
            <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
              <h2>👑 ${NOMINAL_APP_NAME}</h2>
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

// ============================================
// AUTH — TROCAR SENHA INICIAL
// ============================================
app.post('/api/auth/trocar-senha-inicial', autenticar, async (req, res) => {
  try {
    const { novaSenha } = req.body;
    await trocarSenhaInicial(req.usuario.userId, novaSenha);
    res.json({ sucesso: true, mensagem: 'Senha atualizada com sucesso.' });
  } catch (err) {
    res.status(400).json({ erro: err.message });
  }
});

// ============================================
// AUTH — DEFINIR SENHA INICIAL
// ============================================
app.post('/api/auth/definir-senha-inicial', async (req, res) => {
  try {
    const { token, novaSenha } = req.body;
    if (!token || !novaSenha) return res.status(400).json({ message: 'Dados incompletos.' });

    const resultado = await definirSenhaComToken(token, novaSenha);
    res.json(resultado);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Não foi possível definir a senha.' });
  }
});
// ============================================
// AUTH — REDEFINIR SENHA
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
    res.status(500).json({ message: 'Erro ao redefinir senha.' });
  }
});

app.get('/api/auth/perfil', autenticar, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.cliente_id as "clienteId",
              c.nome, c.telefone, c.servico_contratado as "servicoContratado",
              c.dia_vencimento as "diaVencimento", c.foto_url as "fotoUrl"
       FROM usuarios u
       JOIN clientes c ON u.cliente_id = c.id
       WHERE u.id = $1`,
      [req.usuario.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    res.json({ data: rows[0] });
  } catch (err) {
    console.error('[GET /api/auth/perfil]', err);
    res.status(500).json({ message: 'Erro ao buscar perfil.' });
  }
});

// ============================================
// 404
// ============================================
app.use((req, res) => {
  res.status(404).json({ message: `Rota não encontrada: ${req.method} ${req.path}` });
});

// ============================================
// MIDDLEWARE GLOBAL DE TRATAMENTO DE ERROS
// ============================================
app.use((err, req, res, next) => {
  console.error('[GLOBAL ERROR HANDLER]', {
    name: err.name,
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  if (res.headersSent) {
    return next(err);
  }

  if (err.statusCode && err.statusCode >= 400 && err.statusCode < 500) {
    return res.status(err.statusCode).json({ message: err.message || 'Erro na requisição.' });
  }

  res.status(500).json({ message: 'Erro interno no servidor.' });
});

// ============================================
// INICIAR
// ============================================
app.listen(PORT, () => {
  console.log(`🚀 Backend rodando na porta ${PORT}`);
  console.log(`📌 CORS: ${FRONTEND_URL}`);
});

export default app;
