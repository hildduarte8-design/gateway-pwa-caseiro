import { verificarToken } from '../services/authService.js';
import { pool } from '../db.js';

export async function autenticar(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ erro: 'Token não fornecido.' });
  
  const token = authHeader.split(' ')[1];
  try {
    req.user = await verificarToken(token);  // ✅ MUDOU: usuario → user
    next();
  } catch (err) {
    return res.status(401).json({ erro: 'Token inválido, expirado ou revogado.' });
  }
}

export function exigirGestor(req, res, next) {
  if (req.user?.role !== 'gestor') {  // ✅ MUDOU: usuario → user
    return res.status(403).json({ message: 'Acesso restrito a gestores.' });
  }
  next();
}

export async function registrarLog(usuarioId, acao, detalhes, clienteId = null) {
  try {
    await pool.query(
      'INSERT INTO logs_auditoria (usuario_id, acao, detalhes, cliente_id) VALUES ($1, $2, $3, $4)',
      [usuarioId, acao, detalhes, clienteId]
    );
  } catch (err) {
    console.error('[AUDITORIA] Erro ao gravar log:', err);
  }
}
