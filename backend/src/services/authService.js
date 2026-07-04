import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { pool } from '../db.js';

const JWT_SECRET = process.env.JWT_SECRET || 'imperial-secret-key';
const SALT_ROUNDS = 10;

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
    `SELECT u.id, u.email, u.senha_hash, u.cliente_id, u.role,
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
    { userId: usuario.id, clienteId: usuario.cliente_id, email: usuario.email, role: usuario.role },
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

export function verificarToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

// ============================================
// ADMIN — LISTAR TODOS OS CLIENTES
// ============================================
export async function listarClientes() {
  const { rows } = await pool.query(`
    SELECT c.id, c.nome, c.telefone, c.servico_contratado as "servicoContratado",
           c.dia_vencimento as "diaVencimento", c.foto_url as "fotoUrl", c.subscription,
           u.email, u.id as "usuarioId"
    FROM clientes c
    LEFT JOIN usuarios u ON u.cliente_id = c.id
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
  const { rowCount } = await pool.query(`DELETE FROM clientes WHERE id = $1`, [clienteId]);
  if (rowCount === 0) {
    throw new Error('Cliente não encontrado.');
  }
  return true;
}

// ============================================
// RECUPERAÇÃO DE SENHA — GERAR TOKEN
// ============================================
export async function gerarTokenRecuperacao(email) {
  const { rows } = await pool.query(`SELECT id, email FROM usuarios WHERE email = $1`, [email]);
  if (rows.length === 0) {
    return null; // Não revela se o email existe ou não (proteção contra enumeração)
  }
  const token = crypto.randomBytes(32).toString('hex');
  const expira = new Date(Date.now() + 60 * 60 * 1000); // válido por 1 hora

  await pool.query(
    `UPDATE usuarios SET reset_token = $1, reset_token_expira = $2 WHERE id = $3`,
    [token, expira, rows[0].id]
  );

  return { token, email: rows[0].email };
}

// ============================================
// RECUPERAÇÃO DE SENHA — REDEFINIR COM O TOKEN
// ============================================
export async function redefinirSenhaComToken(token, novaSenha) {
  const { rows } = await pool.query(
    `SELECT id, reset_token_expira FROM usuarios WHERE reset_token = $1`,
    [token]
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
    `UPDATE usuarios SET senha_hash = $1, reset_token = NULL, reset_token_expira = NULL WHERE id = $2`,
    [novaSenhaHash, usuario.id]
  );
  return true;
}

// ============================================
// TROCAR SENHA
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
    `UPDATE usuarios SET senha_hash = $1 WHERE id = $2`,
    [novaSenhaHash, usuarioId]
  );
  return true;
}

// ============================================
// ADMIN — CRIAR CLIENTE + USUÁRIO (CONTA COMPLETA)
// ============================================
export async function criarClienteComUsuario({ nome, telefone, servicoContratado, diaVencimento, email, senha, subscription }) {
  // A coluna "subscription" é do tipo JSON no banco — precisa ser um JSON válido,
  // não uma string crua. JSON.stringify('ativa') vira '"ativa"', que o Postgres aceita.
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
