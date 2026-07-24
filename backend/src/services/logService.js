const pool = require('../db');

async function registrarLog(usuarioId, acao, detalhes) {
  try {
    await pool.query(
      'INSERT INTO audit_log (gestor_id, acao, detalhes, criado_em) VALUES ($1, $2, $3, NOW())',
      [usuarioId, acao, detalhes]
    );
  } catch (err) {
    console.error('[registrarLog]', err);
  }
}

module.exports = { registrarLog };
