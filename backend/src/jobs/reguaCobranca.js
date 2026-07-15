/**
 * 👑 RÉGUA DE COBRANÇA AUTOMÁTICA
 * 
 * Arquivo isolado para detecção automática de inadimplência:
 * - 5 dias de atraso: notificar gestor(es)
 * - 10 dias de atraso: notificar gestor(es) + registrar intenção de suspensão de serviço
 * 
 * Status: Implementação isolada (integração com cronService.js vem depois)
 */

import { pool } from '../db.js';
import webpush from 'web-push';
import { env } from '../config/env.js';

/**
 * Notifica TODOS os gestores com subscription ativa via Web Push
 * @param {string} titulo - Título da notificação
 * @param {object} opcoes - Opções do Web Push (body, icon, badge, tag, etc)
 */
async function notificarGestoresAtivos(titulo, opcoes = {}) {
  try {
    // 1. Buscar TODOS os gestores com subscription ativa
    const { rows: gestoresComSubscription } = await pool.query(`
      SELECT DISTINCT
        u.id as usuario_id,
        u.email,
        ps.endpoint,
        ps.auth,
        ps.p256dh
      FROM usuarios u
      JOIN push_subscriptions ps ON u.id = ps.usuario_id
      WHERE u.role = 'gestor'
        AND ps.endpoint IS NOT NULL
      ORDER BY u.email ASC
    `);

    if (gestoresComSubscription.length === 0) {
      console.log('[RÉGUA COBRANÇA] Nenhum gestor com subscription ativa para notificar.');
      return { enviados: 0, tentativas: 0 };
    }

    console.log(`[RÉGUA COBRANÇA] Notificando ${gestoresComSubscription.length} gestor(es)...`);

    let enviados = 0;
    let tentativas = gestoresComSubscription.length;

    // 2. Enviar notificação para cada gestor
    for (const gestor of gestoresComSubscription) {
      try {
        const subscription = {
          endpoint: gestor.endpoint,
          keys: {
            auth: gestor.auth,
            p256dh: gestor.p256dh,
          },
        };

        // Monta payload com contexto de cobrança
        const payload = JSON.stringify({
          title: titulo,
          body: opcoes.body || 'Verifique o painel de cobranças.',
          icon: opcoes.icon || '/icon-192x192.png',
          badge: opcoes.badge || '/badge-96x96.png',
          tag: opcoes.tag || 'regime-cobranca',
          requireInteraction: opcoes.requireInteraction !== false, // Fica até o gestor clicar
          actions: [
            {
              action: 'abrirPainel',
              title: 'Abrir painel',
            },
          ],
        });

        // Envia via Web Push
        await webpush.sendNotification(subscription, payload);
        enviados++;

        console.log(`  ✓ Notificação enviada para ${gestor.email}`);
      } catch (pushErr) {
        // Se subscription expirou ou é inválida, removê-la
        if (pushErr.statusCode === 410 || pushErr.statusCode === 404) {
          console.log(`  ⚠ Subscription expirada para ${gestor.email}, removendo...`);
          await pool.query(
            'DELETE FROM push_subscriptions WHERE usuario_id = $1',
            [gestor.usuario_id]
          );
        } else {
          console.error(`  ✗ Erro ao notificar ${gestor.email}:`, pushErr.message);
        }
      }
    }

    console.log(`[RÉGUA COBRANÇA] Resultado: ${enviados}/${tentativas} notificações enviadas.`);
    return { enviados, tentativas };
  } catch (err) {
    console.error('[RÉGUA COBRANÇA] Erro ao notificar gestores:', err);
    return { enviados: 0, tentativas: 0, erro: err.message };
  }
}

/**
 * Registra log de auditoria para ações automáticas do sistema
 */
async function registrarLogReguaCobranca(acao, detalhes) {
  try {
    await pool.query(
      'INSERT INTO logs_auditoria (usuario_id, acao, detalhes) VALUES ($1, $2, $3)',
      [null, acao, detalhes] // usuario_id = null pois é uma ação automática
    );
  } catch (err) {
    console.error('[RÉGUA COBRANÇA] Erro ao gravar log:', err);
  }
}

/**
 * FUNÇÃO PRINCIPAL: Verificar atrasos (5 e 10 dias) e disparar ações
 * 
 * Lógica:
 * - Usa igualdade exata (= 5, = 10) para não notificar repetidamente
 * - Captura cliente_id, nome do cliente, valor e dias de atraso
 * - Registra log de auditoria para cada bloco de cobranças encontradas
 */
export async function verificarReguaCobranca() {
  try {
    console.log(`[RÉGUA COBRANÇA] Iniciando verificação em ${new Date().toISOString()}`);

    // ========================================
    // BLOCO 1: COBRANÇAS COM EXATAMENTE 5 DIAS DE ATRASO
    // ========================================
    const { rows: atrasos5dias } = await pool.query(`
      SELECT 
        c.id as cobranca_id,
        c.cliente_id,
        cl.nome as cliente_nome,
        c.valor,
        c.descricao,
        c.vencimento,
        (CURRENT_DATE - c.vencimento) as dias_atraso
      FROM cobrancas c
      JOIN clientes cl ON c.cliente_id = cl.id
      WHERE c.status = 'PENDENTE' 
        AND (CURRENT_DATE - c.vencimento) = 5
      ORDER BY c.vencimento ASC
    `);

    if (atrasos5dias.length > 0) {
      console.log(`[RÉGUA COBRANÇA] Encontradas ${atrasos5dias.length} cobrança(s) com 5 dias de atraso.`);

      // Montar resumo para notificação
      const listaClientes5dias = atrasos5dias
        .map(c => `${c.cliente_nome} (${c.dias_atraso}d) — R$ ${(c.valor / 100).toFixed(2)}`)
        .join('\n');

      // Notificar todos os gestores
      const resultNotif5 = await notificarGestoresAtivos(
        '⚠️ Cobrança com 5 dias de atraso',
        {
          body: `${atrasos5dias.length} cliente(s) necessita(m) atenção:\n${listaClientes5dias}`,
          tag: 'regime-5-dias',
        }
      );

      // Registrar auditoria
      await registrarLogReguaCobranca(
        'REGIME_COBRANCA_5DIAS',
        `Detectadas ${atrasos5dias.length} cobrança(s) com exatamente 5 dias de atraso. ${resultNotif5.enviados}/${resultNotif5.tentativas} gestores notificados. Clientes: ${atrasos5dias.map(c => c.cliente_nome).join(', ')}.`
      );
    }

    // ========================================
    // BLOCO 2: COBRANÇAS COM EXATAMENTE 10 DIAS DE ATRASO
    // ========================================
    const { rows: atrasos10dias } = await pool.query(`
      SELECT 
        c.id as cobranca_id,
        c.cliente_id,
        cl.nome as cliente_nome,
        c.valor,
        c.descricao,
        c.vencimento,
        (CURRENT_DATE - c.vencimento) as dias_atraso
      FROM cobrancas c
      JOIN clientes cl ON c.cliente_id = cl.id
      WHERE c.status = 'PENDENTE' 
        AND (CURRENT_DATE - c.vencimento) = 10
      ORDER BY c.vencimento ASC
    `);

    if (atrasos10dias.length > 0) {
      console.log(`[RÉGUA COBRANÇA] Encontradas ${atrasos10dias.length} cobrança(s) com 10 dias de atraso.`);

      // Montar resumo para notificação
      const listaClientes10dias = atrasos10dias
        .map(c => `${c.cliente_nome} (${c.dias_atraso}d) — R$ ${(c.valor / 100).toFixed(2)}`)
        .join('\n');

      // Notificar todos os gestores
      const resultNotif10 = await notificarGestoresAtivos(
        '🔴 CRÍTICO: Cobrança com 10 dias de atraso',
        {
          body: `${atrasos10dias.length} cliente(s) em situação crítica:\n${listaClientes10dias}\n\n⚠️ Serviços podem ser pausados.`,
          tag: 'regime-10-dias',
          requireInteraction: true, // Força interação do gestor
        }
      );

      // TODO: INTEGRAÇÃO COM SERVIÇO EXTERNO
      // Aqui iria a lógica de suspensão de serviço do cliente
      // Por enquanto, apenas registramos a intenção de suspensão no log de auditoria
      // para não "mentir" que uma ação foi tomada quando não foi.
      
      for (const cobr of atrasos10dias) {
        await registrarLogReguaCobranca(
          'REGIME_COBRANCA_10DIAS_SUSPENSAO_STUB',
          `[SUSPENSÃO PENDENTE] Cliente "${cobr.cliente_nome}" (ID #${cobr.cliente_id}) atingiu 10 dias de atraso na cobrança ID #${cobr.cobranca_id}. Integração com serviço externo ainda não implementada — será suspenso quando a API for conectada.`
        );
      }

      // Registrar auditoria consolidada
      await registrarLogReguaCobranca(
        'REGIME_COBRANCA_10DIAS',
        `Detectadas ${atrasos10dias.length} cobrança(s) com exatamente 10 dias de atraso. ${resultNotif10.enviados}/${resultNotif10.tentativas} gestores notificados. Clientes: ${atrasos10dias.map(c => c.cliente_nome).join(', ')}. Ações de suspensão de serviço registradas como PENDENTES de integração.`
      );
    }

    // ========================================
    // RESUMO FINAL
    // ========================================
    if (atrasos5dias.length === 0 && atrasos10dias.length === 0) {
      console.log('[RÉGUA COBRANÇA] Nenhuma cobrança em atraso detectada.');
    }

    console.log(`[RÉGUA COBRANÇA] Verificação concluída em ${new Date().toISOString()}`);
    return {
      encontradas5dias: atrasos5dias.length,
      encontradas10dias: atrasos10dias.length,
      timestamp: new Date().toISOString(),
    };
  } catch (err) {
    console.error('[RÉGUA COBRANÇA] Erro crítico durante verificação:', err);
    await registrarLogReguaCobranca(
      'REGIME_COBRANCA_ERRO',
      `Erro crítico ao executar verificação de régua de cobrança: ${err.message}`
    );
    return { erro: err.message, timestamp: new Date().toISOString() };
  }
}

export default { verificarReguaCobranca };