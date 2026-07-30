import webpush from 'web-push';
import { pool } from '../db.js';
import { env } from '../config/env.js';

webpush.setVapidDetails(env.vapidSubject, env.vapidPublicKey, env.vapidPrivateKey);

// 👑 WHITE-LABEL: Configuração dinâmica de nome para o título das notificações push
const NOMINAL_APP_NAME = process.env.APP_NAME || 'Gateway de Pagamentos';

/**
 * ✅ CORRIGIDO CRÍTICO-03: saveSubscription agora recebe usuarioId do JWT
 * 
 * ANTES: saveSubscription({ customerId, subscription, userAgent })
 *        ❌ customerId vinha do corpo (atacante podia registrar de outro)
 * 
 * DEPOIS: saveSubscription(usuarioId, subscription, userAgent)
 *        ✅ usuarioId vem do JWT (seguro)
 *        ✅ Query busca cliente_id do banco baseado em usuarioId
 */
export async function saveSubscription(usuarioId, subscription, userAgent) {
  const endpoint = subscription?.endpoint;
  const p256dh = subscription?.keys?.p256dh;
  const auth = subscription?.keys?.auth;
  
  if (!endpoint || !p256dh || !auth) {
    throw new Error('Subscription inválida. endpoint, p256dh e auth são obrigatórios.');
  }

  // ✅ NOVO: Validar rate-limit (máx 5 subscriptions por usuário)
  const countResult = await pool.query(
    `SELECT COUNT(*) as count FROM push_subscriptions 
     WHERE usuario_id = $1 AND deletado_em IS NULL`,
    [usuarioId]
  );
  const activeCount = parseInt(countResult.rows[0].count, 10);
  if (activeCount >= 5) {
    throw new Error('Rate limit excedido: máximo 5 subscriptions por usuário');
  }

  // ✅ Buscar cliente_id do usuário (ownership check)
  const userResult = await pool.query(
    `SELECT cliente_id FROM usuarios WHERE id = $1`,
    [usuarioId]
  );
  if (userResult.rows.length === 0) {
    throw new Error('Usuário não encontrado');
  }
  const clienteId = userResult.rows[0].cliente_id;

  // ✅ NOVO: Verificar se já existe subscription com este endpoint
  const existingResult = await pool.query(
    `SELECT id FROM push_subscriptions 
     WHERE usuario_id = $1 AND endpoint = $2 AND deletado_em IS NULL LIMIT 1`,
    [usuarioId, endpoint]
  );
  if (existingResult.rows.length > 0) {
    // Subscription duplicada — retornar a existente
    return {
      id: existingResult.rows[0].id,
      endpoint: endpoint.substring(0, 100),
      cliente_id: clienteId,
      created_at: new Date().toISOString(),
      message: 'Subscription já registrada para este dispositivo'
    };
  }

  // Inserir nova subscription com ownership garantido
  const query = `
    INSERT INTO push_subscriptions (
      usuario_id,
      cliente_id,
      endpoint,
      p256dh,
      auth,
      subscription,
      user_agent
    )
    VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7)
    RETURNING id, endpoint, cliente_id, created_at, updated_at;
  `;
  
  const { rows } = await pool.query(query, [
    usuarioId,
    clienteId || null,
    endpoint,
    p256dh,
    auth,
    JSON.stringify(subscription),
    userAgent ?? null,
  ]);

  return {
    ...rows[0],
    endpoint: rows[0].endpoint.substring(0, 100) + '...' // Ocultar endpoint completo
  };
}

/**
 * ✅ NOVO: Listar subscriptions de um usuário (propriedade garantida)
 */
export async function listarSubscriptions(usuarioId) {
  const { rows } = await pool.query(
    `SELECT id, endpoint, created_at, updated_at
     FROM push_subscriptions
     WHERE usuario_id = $1 AND deletado_em IS NULL
     ORDER BY created_at DESC`,
    [usuarioId]
  );

  return rows.map(row => ({
    id: row.id,
    endpoint: row.endpoint.substring(0, 100) + '...',
    criado_em: row.created_at,
    atualizado_em: row.updated_at
  }));
}

/**
 * ✅ NOVO: Revogar subscription (soft-delete com ownership check)
 */
export async function revogarSubscription(usuarioId, subscriptionId) {
  // Verificar ownership
  const { rows } = await pool.query(
    `SELECT id FROM push_subscriptions
     WHERE id = $1 AND usuario_id = $2`,
    [subscriptionId, usuarioId]
  );

  if (rows.length === 0) {
    throw new Error('Subscription não encontrada ou você não tem permissão para revogá-la');
  }

  // Soft-delete
  await pool.query(
    `UPDATE push_subscriptions SET deletado_em = NOW()
     WHERE id = $1`,
    [subscriptionId]
  );

  return { success: true };
}

/**
 * ✅ NOVO: Enviar notificação de teste
 */
export async function enviarNotificacaoTeste(usuarioId) {
  // Buscar primeira subscription ativa
  const { rows } = await pool.query(
    `SELECT subscription FROM push_subscriptions
     WHERE usuario_id = $1 AND deletado_em IS NULL
     LIMIT 1`,
    [usuarioId]
  );

  if (rows.length === 0) {
    throw new Error('Nenhuma subscription registrada para enviar notificação');
  }

  const subscription = JSON.parse(rows[0].subscription);
  
  const payload = {
    title: '✅ Notificações Funcionando!',
    body: 'Esta é uma notificação de teste do ' + NOMINAL_APP_NAME,
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    tag: 'notificacao-teste',
  };

  await webpush.sendNotification(subscription, JSON.stringify(payload));
  return { success: true };
}

// ============================================
// NOTIFICAÇÕES AUTOMÁTICAS DE VENCIMENTO (usado pelo cron diário)
// ============================================
export async function simulateDueNotifications({ customerId = null, cobrancaId = null, modo = 'lote' } = {}) {
  let query = `
    SELECT
      c.id::text AS customer_id,
      c.nome AS customer_name,
      c.email,
      cb.id::text AS cobranca_id,
      cb.descricao,
      cb.valor,
      cb.vencimento,
      cb.status,
      ps.endpoint,
      ps.subscription
    FROM clientes c
    INNER JOIN cobrancas cb ON cb.cliente_id = c.id
    INNER JOIN push_subscriptions ps ON ps.cliente_id = c.id
    WHERE cb.status IN ('PENDENTE', 'ATRASADA')
    AND ps.deletado_em IS NULL
  `;
  const values = [];
  let index = 1;
  if (cobrancaId) {
    query += ` AND cb.id::text = $${index++}`;
    values.push(cobrancaId);
  } else {
    query += ` AND cb.vencimento::date <= CURRENT_DATE`;
  }
  if (customerId) {
    query += ` AND c.id::text = $${index++}`;
    values.push(customerId);
  }
  query += ` ORDER BY cb.vencimento ASC`;
  const { rows } = await pool.query(query, values);
  const results = await Promise.allSettled(
    rows.map(async (row) => {
      const vencimentoFmt = new Date(row.vencimento).toLocaleDateString('pt-BR');
      const payload = {
        title: modo === 'teste' ? 'Teste de push da cobrança' : 'Cobrança próxima/atrasada',
        body: `Olá ${row.customer_name}, a cobrança "${row.descricao}" no valor de R$ ${Number(row.valor).toFixed(2)} vence/em venceu em ${vencimentoFmt}.`,
        url: `${env.frontendUrl}/dashboard?cobrancaId=${row.cobranca_id}`,
        icon: '/icons/icon-192.png',
        badge: '/icons/badge-96.png',
        tag: `cobranca-${row.cobranca_id}`,
        data: {
          customerId: row.customer_id,
          cobrancaId: row.cobranca_id,
        },
      };
      try {
        await webpush.sendNotification(row.subscription, JSON.stringify(payload));
        return { endpoint: row.endpoint, ok: true, cobrancaId: row.cobranca_id };
      } catch (error) {
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          await pool.query(`UPDATE push_subscriptions SET deletado_em = NOW() WHERE endpoint = $1`, [row.endpoint]);
        }
        return {
          endpoint: row.endpoint,
          ok: false,
          cobrancaId: row.cobranca_id,
          error: error?.body || error?.message || 'Falha ao enviar push',
        };
      }
    })
  );
  const enviados = results.filter((item) => item.status === 'fulfilled' && item.value.ok).length;
  const falhas = results.length - enviados;
  return {
    totalSelecionados: rows.length,
    enviados,
    falhas
  };
}

// ============================================
// NOTIFICAÇÃO MANUAL (botão "Notificar" do painel admin)
// Avisa sobre fatura pendente/atrasada, sob demanda (sem esperar o cron das 9h)
// ============================================
export async function enviarNotificacaoManual(customerId) {
  // Primeiro verifica se existe alguma cobrança pendente/atrasada — sem isso, não há o que notificar
  const { rows: cobrancaRows } = await pool.query(
    `SELECT descricao, valor, vencimento FROM cobrancas
     WHERE cliente_id = $1 AND status IN ('PENDENTE', 'ATRASADA')
     ORDER BY vencimento ASC LIMIT 1`,
    [customerId]
  );

  if (cobrancaRows.length === 0) {
    return {
      totalSelecionados: 0,
      enviados: 0,
      falhas: 0,
      message: 'Este cliente não possui nenhuma cobrança pendente ou atrasada no momento.',
    };
  }
  const cobranca = cobrancaRows[0];

  const { rows } = await pool.query(
    `SELECT c.nome AS customer_name, ps.endpoint, ps.subscription
     FROM clientes c
     INNER JOIN push_subscriptions ps ON ps.cliente_id = c.id
     WHERE c.id::text = $1 AND ps.deletado_em IS NULL`,
    [String(customerId)]
  );

  if (rows.length === 0) {
    return {
      totalSelecionados: 0,
      enviados: 0,
      falhas: 0,
      message: 'Este cliente ainda não ativou as notificações no aparelho dele.',
    };
  }

  const vencimentoFmt = new Date(cobranca.vencimento).toLocaleDateString('pt-BR');
  const payload = {
    title: NOMINAL_APP_NAME, // 👑 O Nome que vai aparecer no topo da notificação no celular
    body: `Olá ${rows[0].customer_name}! A cobrança "${cobranca.descricao}" no valor de R$ ${Number(cobranca.valor).toFixed(2)} vence/venceu em ${vencimentoFmt}.`,
    url: `${env.frontendUrl}`,
    icon: '/icons/icon-192.png',
    badge: '/icons/badge-96.png',
    tag: 'notificacao-manual',
  };

  const results = await Promise.allSettled(
    rows.map(async (row) => {
      try {
        await webpush.sendNotification(row.subscription, JSON.stringify(payload));
        return { ok: true };
      } catch (error) {
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          await pool.query(`UPDATE push_subscriptions SET deletado_em = NOW() WHERE endpoint = $1`, [row.endpoint]);
        }
        return { ok: false };
      }
    })
  );

  const enviados = results.filter((r) => r.status === 'fulfilled' && r.value.ok).length;
  return { totalSelecionados: rows.length, enviados, falhas: rows.length - enviados };
}
