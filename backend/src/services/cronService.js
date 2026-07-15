import cron from 'node-cron';
import { pool } from '../db.js';
import { verificarReguaCobranca } from '../jobs/reguaCobranca.js';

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
    console.log(`\n🔔 CRON DISPARADO às ${new Date().toISOString()}`);
    
    try {
      // ========================================
      // JOB 1: Buscar cobranças vencendo hoje
      // ========================================
      console.log('[CRON] Executando: buscarCobrancasVencendoHoje()');
      const cobrancas = await buscarCobrancasVencendoHoje();
      console.log(`[CRON] ✅ Cobranças encontradas hoje: ${cobrancas.length}`);

      // ========================================
      // JOB 2: Verificar régua de cobrança (5/10 dias)
      // ========================================
      console.log('[CRON] Executando: verificarReguaCobranca()');
      const resultadoRegua = await verificarReguaCobranca();
      console.log(`[CRON] ✅ Régua de cobrança: ${resultadoRegua.encontradas5dias} atrasos de 5 dias, ${resultadoRegua.encontradas10dias} atrasos de 10 dias`);

      // ========================================
      // RESUMO FINAL DO CRON
      // ========================================
      console.log(`[CRON] Verificação completa. Próxima execução: amanhã às 09:00 UTC`);
      console.log('');
    } catch (error) {
      console.error('[CRON] ERRO CRÍTICO durante execução:', error.message);
      console.error(error.stack);
    }
  });
}