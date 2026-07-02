import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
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
    `SELECT u.id, u.email, u.senha_hash, u.cliente_id,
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
    { userId: usuario.id, clienteId: usuario.cliente_id, email: usuario.email },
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
    },
  };
}

export function verificarToken(token) {
  return jwt.verify(token, JWT_SECRET);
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
export async function criarClienteComUsuario({ nome, telefone, servicoContratado, diaVencimento, email, senha }) {
  const clienteResult = await pool.query(
    `INSERT INTO clientes (nome, telefone, servico_contratado, dia_vencimento)
     VALUES ($1, $2, $3, $4) RETURNING id`,
    [nome, telefone || '', servicoContratado || null, diaVencimento || null]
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
