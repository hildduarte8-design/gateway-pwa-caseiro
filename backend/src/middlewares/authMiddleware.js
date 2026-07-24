import { verificarToken } from '../services/authService.js';
import { pool } from '../db.js';

export async function autenticar(req, res, next) {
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

export function exigirGestor(req, res, next) {
  if (req.usuario?.role !== 'gestor') {
    return res.status(403).json({ message: 'Acesso restrito a gestores.' });
  }
  next();
}

export async function registrarLog(usuarioId, acao, detalhes) {
  try {
    await pool.query(
      'INSERT INTO logs_auditoria (usuario_id, acao, detalhes) VALUES ($1, $2, $3)',
      [usuarioId, acao, detalhes]
    );
  } catch (err) {
    console.error('[AUDITORIA] Erro ao gravar log:', err);
  }
}
