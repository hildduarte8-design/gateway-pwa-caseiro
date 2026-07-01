import cron from 'node-cron';
import { pool } from '../db.js';

async function buscarCobrancasVencendoHoje() {
  try {
    const hoje = new Date().toISOString().split('T')[0];
    const { rows } = await pool.query(`
      SELECT 
        cb.id, 
        cb.valor, 
        cb.vencimento, 
        cb.descricao,
        cl.nome, 
        cl.telefone
      FROM cobrancas cb
      JOIN clientes cl ON cb.cliente_id = cl.id
      WHERE DATE(cb.vencimento) = $1 
        AND cb.status = 'PENDENTE'
      ORDER BY cb.id ASC
    `, [hoje]);
    return rows;
  } catch (error) {
    console.error('Erro ao buscar cobranças:', error.message);
    return [];
  }
}

export function iniciarCronCobrancas() {
  console.log('Cron de cobranças iniciado — roda às 09:00 diariamente.');

  cron.schedule('0 9 * * *', async () => {
    console.log('CRON DISPARADO — aguardando integração WhatsApp Cloud API.');
    try {
      const cobrancas = await buscarCobrancasVencendoHoje();
      console.log(`Cobranças encontradas hoje: ${cobrancas.length}`);
    } catch (error) {
      console.error('ERRO CRÍTICO no Cron:', error.message);
    }
  });
}
