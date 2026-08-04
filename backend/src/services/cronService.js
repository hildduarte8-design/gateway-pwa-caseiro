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

// ============================================================================
// LGPD C-03: EXPURGO AUTOMÁTICO DE LOGS (60+ dias)
// ============================================================================

/**
 * Expurga logs de auditoria com mais de 60 dias
 * Mantém: últimos 60 dias
 * Deleta: tudo mais antigo
 * Retorna: quantidade de registros deletados
 */
async function expurgarLogsAntigos() {
  try {
    const dataLimite = new Date();
    dataLimite.setDate(dataLimite.getDate() - 60); // 60 dias atrás

    console.log(`[EXPURGO LOGS] Data limite: ${dataLimite.toISOString().split('T')[0]}`);

    // Contar quantos vão ser deletados
    const { rows: contagem } = await pool.query(
      `SELECT COUNT(*) as total FROM logs_auditoria WHERE criado_em < $1`,
      [dataLimite]
    );

    const totalADeletar = contagem[0]?.total || 0;

    if (totalADeletar === 0) {
      console.log('[EXPURGO LOGS] ✅ Nenhum log para expurgar (todos com menos de 60 dias)');
      return {
        success: true,
        deletados: 0,
        mensagem: 'Nenhum log com mais de 60 dias encontrado',
      };
    }

    // Executar DELETE
    const { rowCount } = await pool.query(
      `DELETE FROM logs_auditoria WHERE criado_em < $1`,
      [dataLimite]
    );

    console.log(`[EXPURGO LOGS] ✅ ${rowCount} registros deletados com sucesso`);
    console.log(`[EXPURGO LOGS] Data limite: ${dataLimite.toISOString().split('T')[0]}`);

    return {
      success: true,
      deletados: rowCount || 0,
      mensagem: `${rowCount || 0} logs expurgados com sucesso`,
      dataLimite: dataLimite.toISOString(),
    };
  } catch (error) {
    console.error('[EXPURGO LOGS] ❌ ERRO ao expurgar logs:', error.message);
    return {
      success: false,
      deletados: 0,
      erro: error.message,
    };
  }
}

/**
 * Inicia o cron que roda expurgo automático todos os dias às 02:00 UTC
 */
export function iniciarCronExpurgoLogs() {
  console.log('🧹 Cron de expurgo de logs iniciado — roda diariamente às 02:00 UTC.');

  cron.schedule('0 2 * * *', async () => {
    console.log(`\n🧹 CRON EXPURGO LOGS DISPARADO às ${new Date().toISOString()}`);

    try {
      const resultado = await expurgarLogsAntigos();

      if (resultado.success) {
        console.log(`[CRON EXPURGO] ✅ ${resultado.deletados} logs deletados`);
        console.log(`[CRON EXPURGO] Próxima execução: amanhã às 02:00 UTC`);
      } else {
        console.error(`[CRON EXPURGO] ❌ Erro: ${resultado.erro}`);
      }
    } catch (error) {
      console.error('[CRON EXPURGO] ERRO CRÍTICO durante execução:', error.message);
      console.error(error.stack);
    }

    console.log('');
  });
}

// ============================================================================
// ✅ NO SEU server.js, ADICIONE APÓS iniciarCronCobrancas():
// ============================================================================
// iniciarCronExpurgoLogs(); // ← ADICIONE ISTO

// ============================================================================
// FUNÇÃO PARA USAR EM ENDPOINT MANUAL (veja adminRoutes.js)
// ============================================================================
export async function expurgarLogsManual() {
  return await expurgarLogsAntigos();
}
