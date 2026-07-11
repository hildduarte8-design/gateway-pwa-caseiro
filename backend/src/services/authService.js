import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { pool } from '../db.js';
import { registrarUsuario, loginUsuario, verificarToken, atualizarFotoPerfil, trocarSenha, criarClienteComUsuario, listarClientes, editarCliente, removerCliente, reativarCliente, gerarTokenRecuperacao, redefinirSenhaComToken } from './services/authService.js';

// ============================================
// SECRET DO JWT — SEM FALLBACK FRACO
// Se a variável de ambiente não existir, o servidor recusa subir
// em vez de usar silenciosamente uma chave fixa e pública no código.
// ============================================
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error(
    'JWT_SECRET não configurado nas variáveis de ambiente. ' +
    'Defina JWT_SECRET no Render antes de subir o servidor.'
  );
}

const SALT_ROUNDS = 10;

// ============================================
// Utilitário: hash de tokens de recuperação (não guardamos o token cru no banco)
// ============================================
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function atualizarFotoPerfil(clienteId, fotoUrl) {
  const { rows } = await pool.query(
    `UPDATE clientes SET foto_url = $1 WHERE id = $2 RETURNING id, foto_url`,
    [fotoUrl, clienteId]
  );
  return rows[0];
}

export async function registrarUsuario({ clienteId, email, senha }) {
  const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);
  const { rows } = await pool.query(
    `INSERT INTO usuarios (cliente_id, email, senha_hash)
     VALUES ($1, $2, $3)
     RETURNING id, cliente_id, email, criado_em`,
    [clienteId, email, senhaHash]
  );
  return rows[0];
}

export async function loginUsuario({ email, senha }) {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.senha_hash, u.cliente_id, u.role, u.token_version,
            c.nome, c.telefone, c.servico_contratado, c.dia_vencimento, c.foto_url
     FROM usuarios u
     JOIN clientes c ON u.cliente_id = c.id
     WHERE u.email = $1`,
    [email]
  );
  if (rows.length === 0) {
    throw new Error('Email ou senha inválidos.');
  }
  const usuario = rows[0];
  const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
  if (!senhaValida) {
    throw new Error('Email ou senha inválidos.');
  }
  const token = jwt.sign(
    {
      userId: usuario.id,
      clienteId: usuario.cliente_id,
      email: usuario.email,
      role: usuario.role,
      tokenVersion: usuario.token_version,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  return {
    token,
    usuario: {
      id: usuario.id,
      email: usuario.email,
      clienteId: usuario.cliente_id,
      nome: usuario.nome,
      telefone: usuario.telefone,
      servicoContratado: usuario.servico_contratado,
      diaVencimento: usuario.dia_vencimento,
      fotoUrl: usuario.foto_url,
      role: usuario.role,
    },
  };
}

// ============================================
// VERIFICAR TOKEN — agora checa também a versão no banco
// Lança erro se o token foi revogado (troca de senha, logout forçado, etc.)
// ============================================
export async function verificarToken(token) {
  const payload = jwt.verify(token, JWT_SECRET);

  const { rows } = await pool.query(
    `SELECT token_version FROM usuarios WHERE id = $1`,
    [payload.userId]
  );

  if (rows.length === 0) {
    throw new Error('Usuário não encontrado.');
  }

  if (rows[0].token_version !== payload.tokenVersion) {
    throw new Error('Token revogado. Faça login novamente.');
  }

  return payload;
}

// ============================================
// LOGOUT FORÇADO / REVOGAR TODOS OS TOKENS DE UM USUÁRIO
// Incrementa a versão — todo token emitido antes deixa de ser válido.
// Use isso: ao trocar senha, ao redefinir senha via link, ou manualmente
// (ex: botão "Sair de todos os dispositivos" ou ação de um gestor).
// ============================================
export async function revogarTokens(usuarioId) {
  await pool.query(
    `UPDATE usuarios SET token_version = token_version + 1 WHERE id = $1`,
    [usuarioId]
  );
}

// ============================================
// ADMIN — LISTAR TODOS OS CLIENTES
// ============================================
export async function listarClientes(incluirDesativados = false) {
  const filtro = incluirDesativados ? '' : 'WHERE c.deletado_em IS NULL';
  
  const { rows } = await pool.query(`
    SELECT c.id, c.nome, c.telefone, c.servico_contratado as "servicoContratado",
           c.dia_vencimento as "diaVencimento", c.foto_url as "fotoUrl", c.subscription,
           c.deletado_em as "deletadoEm",
           u.email, u.id as "usuarioId"
    FROM clientes c
    LEFT JOIN usuarios u ON u.cliente_id = c.id
    ${filtro}
    ORDER BY c.nome ASC
  `);
  return rows;
}

// ============================================
// ADMIN — EDITAR CLIENTE
// ============================================
export async function editarCliente(clienteId, { nome, telefone, servicoContratado, diaVencimento, subscription }) {
  const { rows } = await pool.query(
    `UPDATE clientes
     SET nome = COALESCE($1, nome),
         telefone = COALESCE($2, telefone),
         servico_contratado = COALESCE($3, servico_contratado),
         dia_vencimento = COALESCE($4, dia_vencimento),
         subscription = COALESCE($5, subscription)
     WHERE id = $6
     RETURNING id, nome, telefone, servico_contratado as "servicoContratado", dia_vencimento as "diaVencimento", subscription`,
    [nome, telefone, servicoContratado, diaVencimento, subscription, clienteId]
  );
  if (rows.length === 0) {
    throw new Error('Cliente não encontrado.');
  }
  return rows[0];
}

// ============================================
// ADMIN — REMOVER CLIENTE (e usuário/cobranças em cascata)
// ============================================
export async function removerCliente(clienteId) {
  const { rowCount } = await pool.query(
    `UPDATE clientes SET deletado_em = NOW() WHERE id = $1 AND deletado_em IS NULL`,
    [clienteId]
  );
  if (rowCount === 0) {
    throw new Error('Cliente não encontrado ou já está desativado.');
  }
  return true;
}

// ============================================
// ADMIN — REATIVAR CLIENTE (desfaz soft-delete)
// ============================================
export async function reativarCliente(clienteId) {
  const { rows } = await pool.query(
    `UPDATE clientes SET deletado_em = NULL WHERE id = $1 AND deletado_em IS NOT NULL
     RETURNING id, nome`,
    [clienteId]
  );
  if (rows.length === 0) {
    throw new Error('Cliente não encontrado ou já está ativo.');
  }
  return rows[0];
}

// ============================================
// RECUPERAÇÃO DE SENHA — GERAR TOKEN
// Agora salva apenas o HASH do token no banco. O token cru só existe
// no e-mail enviado ao usuário — se o banco vazar, o token não serve pra nada.
// ============================================
export async function gerarTokenRecuperacao(email) {
  const { rows } = await pool.query(`SELECT id, email FROM usuarios WHERE email = $1`, [email]);
  if (rows.length === 0) {
    return null; // Não revela se o email existe ou não (proteção contra enumeração)
  }
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expira = new Date(Date.now() + 60 * 60 * 1000); // válido por 1 hora

  await pool.query(
    `UPDATE usuarios SET reset_token = $1, reset_token_expira = $2 WHERE id = $3`,
    [tokenHash, expira, rows[0].id]
  );

  // O token CRU (não o hash) é o que vai no link do e-mail.
  return { token, email: rows[0].email };
}

// ============================================
// RECUPERAÇÃO DE SENHA — REDEFINIR COM O TOKEN
// Compara o hash do token recebido com o hash salvo.
// Ao redefinir, revoga todos os tokens JWT antigos desse usuário.
// ============================================
export async function redefinirSenhaComToken(token, novaSenha) {
  const tokenHash = hashToken(token);
  const { rows } = await pool.query(
    `SELECT id, reset_token_expira FROM usuarios WHERE reset_token = $1`,
    [tokenHash]
  );
  if (rows.length === 0) {
    throw new Error('Link inválido ou já utilizado.');
  }
  const usuario = rows[0];
  if (new Date(usuario.reset_token_expira) < new Date()) {
    throw new Error('Link expirado. Solicite um novo.');
  }

  const novaSenhaHash = await bcrypt.hash(novaSenha, SALT_ROUNDS);
  await pool.query(
    `UPDATE usuarios
     SET senha_hash = $1, reset_token = NULL, reset_token_expira = NULL, token_version = token_version + 1
     WHERE id = $2`,
    [novaSenhaHash, usuario.id]
  );
  return true;
}

// ============================================
// TROCAR SENHA
// Ao trocar, revoga todos os tokens JWT antigos — se alguém tinha
// roubado um token antes da troca, ele para de funcionar imediatamente.
// ============================================
export async function trocarSenha(usuarioId, senhaAtual, novaSenha) {
  const { rows } = await pool.query(
    `SELECT senha_hash FROM usuarios WHERE id = $1`,
    [usuarioId]
  );
  if (rows.length === 0) {
    throw new Error('Usuário não encontrado.');
  }
  const senhaValida = await bcrypt.compare(senhaAtual, rows[0].senha_hash);
  if (!senhaValida) {
    throw new Error('Senha atual incorreta.');
  }
  const novaSenhaHash = await bcrypt.hash(novaSenha, SALT_ROUNDS);
  await pool.query(
    `UPDATE usuarios SET senha_hash = $1, token_version = token_version + 1 WHERE id = $2`,
    [novaSenhaHash, usuarioId]
  );
  return true;
}

// ============================================
// ADMIN — CRIAR CLIENTE + USUÁRIO (CONTA COMPLETA)
// ============================================
export async function criarClienteComUsuario({ nome, telefone, servicoContratado, diaVencimento, email, senha, subscription }) {
  const subscriptionJson = JSON.stringify(subscription || 'ativa');

  const clienteResult = await pool.query(
    `INSERT INTO clientes (nome, telefone, servico_contratado, dia_vencimento, subscription)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [nome, telefone || '', servicoContratado || null, diaVencimento || null, subscriptionJson]
  );
  const clienteId = clienteResult.rows[0].id;

  const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);
  const usuarioResult = await pool.query(
    `INSERT INTO usuarios (cliente_id, email, senha_hash)
     VALUES ($1, $2, $3) RETURNING id, cliente_id, email`,
    [clienteId, email, senhaHash]
  );

  return { cliente: { id: clienteId, nome }, usuario: usuarioResult.rows[0] };
}
