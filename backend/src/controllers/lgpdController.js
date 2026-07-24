import { pool } from '../db.js';

export const expurgarDadosCliente = async (id) => {
  const clientReq = await pool.connect();

  try {
    await clientReq.query('BEGIN');

    const clienteRes = await clientReq.query('SELECT * FROM clientes WHERE id = $1', [id]);
    if (clienteRes.rows.length === 0) {
      throw new Error('Cliente não encontrado');
    }

    await clientReq.query(`
      UPDATE clientes
      SET 
        nome = 'Titular Expurgado (LGPD)',
        telefone = 'EXP-' || id,
        atualizado_em = NOW()
      WHERE id = $1
    `, [id]);

    try {
      await clientReq.query(`UPDATE clientes SET cpf_cnpj = 'EXP-' || id WHERE id = $1`, [id]);
    } catch(e) {
      try {
        await clientReq.query(`UPDATE clientes SET cpf = 'EXP-' || id WHERE id = $1`, [id]);
      } catch(e2) {}
    }

    await clientReq.query(`
      UPDATE usuarios
      SET email = 'expurgado-' || id || '@lgpd.local', senha_hash = 'expurgado', status = 'desativado'
      WHERE cliente_id = $1
    `, [id]);

    const usuarioRes = await clientReq.query('SELECT id FROM usuarios WHERE cliente_id = $1', [id]);
    if (usuarioRes.rows.length > 0) {
      await clientReq.query('DELETE FROM invite_tokens WHERE usuario_id = $1', [usuarioRes.rows[0].id]);
    }

    await clientReq.query('COMMIT');
    return { sucesso: true };
  } catch (error) {
    await clientReq.query('ROLLBACK');
    console.error('Erro no expurgo LGPD:', error);
    throw error;
  } finally {
    clientReq.release();
  }
};

export const gerarPortabilidadeCliente = async (id) => {
  return { message: 'Portabilidade em desenvolvimento' };
};
