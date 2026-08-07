// backend/src/middlewares/authMiddleware.js
import { verificarToken } from '../services/authService.js';
import { pool } from '../db.js';

export async function autenticar(req, res, next) {
  // 🚨 CRUCIAL: Libera requisições OPTIONS do CORS imediatamente (evita 401 no preflight)
  if (req.method === 'OPTIONS') {
    return next();
  }

  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ erro: 'Token não fornecido.' });

  const token = authHeader.split(' ')[1];
  try {
    req.user = await verificarToken(token);
    next();
  } catch (err) {
    return res.status(401).json({ erro: 'Token inválido, expirado ou revogado.' });
  }
}

export function exigirGestor(req, res, next) {
  const role = req.user?.role;
  if (req.user?.role !== 'admin') {
    return res.status(403).json({ message: 'Acesso restrito a gestores.' });
  }
  next();
}

// ✅ Tabela logs_auditoria só tem (usuario_id, acao, detalhes) —
// não existe coluna cliente_id. O clienteId entra dentro do texto de "detalhes".
export async function registrarLog(usuarioId, acao, detalhes, clienteId = null) {
  try {
    const detalhesFinal = clienteId
      ? `${detalhes} (cliente ID: ${clienteId})`
      : detalhes;

    await pool.query(
      'INSERT INTO logs_auditoria (usuario_id, acao, detalhes) VALUES ($1, $2, $3)',
      [usuarioId, acao, detalhesFinal]
    );
  } catch (err) {
    console.error('[AUDITORIA] Erro ao gravar log:', err);
  }
}
