import webpush from 'web-push';
import { pool } from '../db.js';
import { env } from '../config/env.js';

webpush.setVapidDetails(env.vapidSubject, env.vapidPublicKey, env.vapidPrivateKey);

// 👑 WHITE-LABEL: Configuração dinâmica de nome para o título das notificações push
const NOMINAL_APP_NAME = process.env.APP_NAME || 'Gateway de Pagamentos';

export async function saveSubscription({ customerId, subscription, userAgent }) {
  const endpoint = subscription?.endpoint;
  const p256dh = subscription?.keys?.p256dh;
  const auth = subscription?.keys?.auth;
  if (!endpoint || !p256dh || !auth) {
    throw new Error('Subscription inválida. endpoint, p256dh e auth são obrigatórios.');
  }
  const query = `
    INSERT INTO push_subscriptions (
      customer_id,
      endpoint,
      p256dh,
      auth,
      subscription,
      user_agent
    )
    VALUES ($1, $2, $3, $4, $5::jsonb, $6)
    ON CONFLICT (endpoint)
    DO UPDATE SET
      customer_id = EXCLUDED.customer_id,
      p256dh = EXCLUDED.p256dh,
      auth = EXCLUDED.auth,
      subscription = EXCLUDED.subscription,
      user_agent = EXCLUDED.user_agent,
      updated_at = NOW()
    RETURNING id, endpoint, customer_id, created_at, updated_at;
  `;
  const { rows } = await pool.query(query, [
    customerId ?? null,
    endpoint,
    p256dh,
    auth,
    JSON.stringify(subscription),
    userAgent ?? null,
  ]);
  return rows[0];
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
    INNER JOIN push_subscriptions ps ON ps.customer_id = c.id
    WHERE cb.status IN ('PENDENTE', 'ATRASADA')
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
          await pool.query(`DELETE FROM push_subscriptions WHERE endpoint = $1`, [row.endpoint]);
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
     INNER JOIN push_subscriptions ps ON ps.customer_id = c.id
     WHERE c.id::text = $1`,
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
          await pool.query(`DELETE FROM push_subscriptions WHERE endpoint = $1`, [row.endpoint]);
        }
        return { ok: false };
      }
    })
  );

  const enviados = results.filter((r) => r.status === 'fulfilled' && r.value.ok).length;
  return { totalSelecionados: rows.length, enviados, falhas: rows.length - enviados };
}
