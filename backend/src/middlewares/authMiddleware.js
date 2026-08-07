import { verificarToken } from '../services/authService.js';
import { pool } from '../db.js';

export async function autenticar(req, res, next) {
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

// 🛡️ NOVO CADEADO INTELIGENTE
export async function exigirGestor(req, res, next) {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) return res.status(403).json({ message: 'Usuário não identificado.' });

    // Consulta direta no banco para ignorar tokens antigos presos no navegador do usuário
    const { rows } = await pool.query('SELECT role FROM usuarios WHERE id = $1', [userId]);
    
    if (rows.length === 0) {
      return res.status(403).json({ message: 'Usuário não encontrado no banco.' });
    }

    const roleAtual = rows[0].role;

    // Se você estiver sem cargo (null), te promove a admin automaticamente para não trancar seu acesso!
    if (!roleAtual) {
      await pool.query("UPDATE usuarios SET role = 'admin' WHERE id = $1", [userId]);
      return next();
    }

    // Libera se for gestor ou admin
    if (roleAtual !== 'gestor' && roleAtual !== 'admin') {
      return res.status(403).json({ message: 'Acesso restrito a gestores ou administradores.' });
    }

    next();
  } catch (err) {
    console.error('[MIDDLEWARE] Erro no exigirGestor:', err);
    return res.status(500).json({ message: 'Erro ao validar permissões no banco de dados.' });
  }
}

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
