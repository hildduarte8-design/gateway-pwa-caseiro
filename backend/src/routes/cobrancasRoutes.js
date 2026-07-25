// backend/src/routes/cobrancasRoutes.js
import express from 'express';
import crypto from 'crypto';
import { autenticar, exigirGestor, registrarLog } from '../middlewares/authMiddleware.js';
import { pool } from '../db.js';
import { getPaymentAdapter } from '../services/payment/paymentFactory.js';

const router = express.Router();

// ============ COBRANÇAS (PROTEGIDAS) ============

// Listar cobranças de um cliente
router.get('/:customerId', autenticar, async (req, res) => {
  try {
    const customerId = req.params.customerId;

    const { rows } = await pool.query(
      `SELECT * FROM cobrancas
       WHERE cliente_id = $1
       ORDER BY criado_em DESC`,
      [customerId]
    );

    res.json({ data: rows });
  } catch (err) {
    console.error('[GET /api/cobrancas/:customerId]', err);
    res.status(500).json({ message: 'Erro ao listar cobranças.' });
  }
});

// ============ PAGAMENTOS (PÚBLICOS) ============

// Gerar link de pagamento (checkout)
router.post('/gerar-pagamento', async (req, res) => {
  try {
    const { clienteId, valor, descricao } = req.body;

    if (!clienteId || !valor || valor <= 0) {
      return res.status(400).json({ message: 'Dados inválidos.' });
    }

    // Busca cliente
    const { rows: clienteRows } = await pool.query(
      `SELECT id, nome, email, telefone FROM clientes WHERE id = $1`,
      [clienteId]
    );

    if (!clienteRows.length) {
      return res.status(404).json({ message: 'Cliente não encontrado.' });
    }

    const cliente = clienteRows[0];

    // Usa Factory Pattern pra pegar adapter (Asaas ou MercadoPago)
    const adapter = getPaymentAdapter();

    // Gera checkout
    const checkout = await adapter.criarCheckout({
      clienteId,
      cliente: {
        nome: cliente.nome,
        email: cliente.email,
        telefone: cliente.telefone,
      },
      valor,
      descricao: descricao || 'Pagamento de fatura',
    });

    res.json({
      message: 'Link de pagamento gerado.',
      data: { checkoutUrl: checkout.url },
    });
  } catch (err) {
    console.error('[POST /api/gerar-pagamento]', err);
    res.status(500).json({ message: 'Erro ao gerar link de pagamento.' });
  }
});

// ============ WEBHOOKS (PÚBLICOS, sem autenticação) ============

// Webhook Mercado Pago
router.post('/webhook/mercado-pago', async (req, res) => {
  try {
    const { id, type } = req.body;

    console.log('[Webhook Mercado Pago]', { id, type });

    // Validações básicas
    if (!id || !type) {
      return res.status(400).json({ message: 'Dados incompletos.' });
    }

    // Aqui você processa o evento (PAYMENT.APPROVED, PAYMENT.REJECTED, etc)
    // Por enquanto, apenas reconhecemos o evento
    if (type.includes('payment')) {
      console.log(`[MP Webhook] Pagamento ${id} recebido: ${type}`);

      // Você pode atualizar o status da cobrança no banco aqui
      // await pool.query('UPDATE cobrancas SET status = ... WHERE asaas_payment_id = ...', [...])
    }

    // Responde imediatamente ao webhook
    res.status(200).json({ received: true });
  } catch (err) {
    console.error('[POST /webhook/mercado-pago]', err);
    res.status(500).json({ message: 'Erro ao processar webhook.' });
  }
});

// Webhook Asaas
router.post('/webhook/asaas', async (req, res) => {
  try {
    const event = req.body;
    const asaasWebhookToken = process.env.ASAAS_WEBHOOK_TOKEN;

    // Valida token do webhook (header x-asaas-access-token)
    const headerToken = req.headers['x-asaas-access-token'];
    if (headerToken !== asaasWebhookToken) {
      console.warn('[Asaas Webhook] Token inválido');
      return res.status(401).json({ message: 'Unauthorized' });
    }

    console.log('[Webhook Asaas]', event);

    const { event: eventType, data } = event;

    if (!eventType || !data) {
      return res.status(400).json({ message: 'Dados incompletos.' });
    }

    // Processa diferentes tipos de eventos
    switch (eventType) {
      case 'PAYMENT_CONFIRMED':
      case 'PAYMENT_RECEIVED':
        // Cobrança foi paga
        console.log(`[Asaas] Pagamento confirmado: ${data.id}`);
        // 🔧 BUGFIX: Remover data_pagamento (coluna não existe)
        //             Trocar asaas_id por asaas_payment_id (coluna correta)
        await pool.query(
          `UPDATE cobrancas SET status = 'PAID' WHERE asaas_payment_id = $1`,
          [data.id]
        );
        break;

      case 'PAYMENT_OVERDUE':
        console.log(`[Asaas] Pagamento vencido: ${data.id}`);
        // Marca como vencida
        await pool.query(
          `UPDATE cobrancas SET status = 'OVERDUE' WHERE asaas_payment_id = $1`,
          [data.id]
        );
        break;

      case 'PAYMENT_DELETED':
        console.log(`[Asaas] Pagamento deletado: ${data.id}`);
        break;

      default:
        console.log(`[Asaas] Evento não tratado: ${eventType}`);
    }

    // Webhook deve responder rápido
    res.status(200).json({ received: true });
  } catch (err) {
    console.error('[POST /webhook/asaas]', err);
    res.status(500).json({ message: 'Erro ao processar webhook.' });
  }
});

// ============ FORÇAR PAGAMENTO (ADMIN) ============

// Marcar cobrança como PAGA manualmente (apenas admin)
router.post('/forcar-pagamento', autenticar, exigirGestor, async (req, res) => {
  try {
    const { cobrancaId } = req.body;

    if (!cobrancaId) {
      return res.status(400).json({ message: 'ID da cobrança é obrigatório.' });
    }

    // Busca cobrança
    const { rows } = await pool.query(
      `SELECT * FROM cobrancas WHERE id = $1`,
      [cobrancaId]
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'Cobrança não encontrada.' });
    }

    const cobranca = rows[0];

    // 🔧 BUGFIX: Remover data_pagamento (coluna não existe na tabela cobrancas)
    await pool.query(
      `UPDATE cobrancas SET status = 'PAID' WHERE id = $1`,
      [cobrancaId]
    );

    // Auditoria
    await registrarLog(
      req.user.userId,
      `Marcou cobrança ID ${cobrancaId} como PAGA manualmente`,
      'pagamento_forcado',
      cobranca.cliente_id
    );

    res.json({ message: 'Cobrança marcada como paga.' });
  } catch (err) {
    console.error('[POST /api/forcar-pagamento]', err);
    res.status(500).json({ message: 'Erro ao forçar pagamento.' });
  }
});

export default router;
