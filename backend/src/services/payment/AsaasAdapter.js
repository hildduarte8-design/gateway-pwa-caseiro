/**
 * ============================================
 * ASAAS ADAPTER - VERSÃO COM ASSINATURA RECORRENTE E SEGURANÇA
 * ============================================
 * Sandbox: https://api-sandbox.asaas.com/v3
 * Produção: https://api.asaas.com/v3
 */

import { pool } from '../../db.js';
import { PaymentAdapter } from './PaymentAdapter.js';

export class AsaasAdapter extends PaymentAdapter {
  constructor(apiKey) {
    super();
    if (!apiKey) {
      throw new Error(
        '[AsaasAdapter] API key não fornecida. ' +
        'Configure ASAAS_API_KEY no .env'
      );
    }
    this.apiKey = apiKey;

    // 🔧 Detecta sandbox pelo prefixo correto da chave Asaas
    this.isSandbox = apiKey.startsWith('$aact_hmlg_') || apiKey.toLowerCase().includes('sandbox');

    // 🔧 URL CORRIGIDA: api-sandbox (o domínio "sandbox.asaas.com" é o painel/login, não a API)
    this.apiBaseUrl = this.isSandbox
      ? 'https://api-sandbox.asaas.com/v3'
      : 'https://api.asaas.com/v3';

    console.log(`[AsaasAdapter] Inicializado - Ambiente: ${this.isSandbox ? 'SANDBOX' : 'PRODUÇÃO'}`);
    console.log(`[AsaasAdapter] URL Base: ${this.apiBaseUrl}`);
  }

  /**
   * Criar cobrança AVULSA via Asaas (usado no fluxo manual antigo)
   * @param {Object} input - { customerId, cobrancaId, valor, descricao, vencimento, frontendUrl }
   */
  async createCheckout(input) {
    try {
      console.log('[AsaasAdapter.createCheckout] Iniciando...', {
        customerId: input.customerId,
        cobrancaId: input.cobrancaId,
        valor: input.valor,
        vencimento: input.vencimento,
      });

      const customerId = await this.getOrCreateCustomer(input.customerId);
      console.log('[AsaasAdapter] Customer ID:', customerId);

      const paymentPayload = {
        customer: customerId,
        billingType: 'PIX',
        value: parseFloat(String(input.valor)),
        dueDate: input.vencimento, // YYYY-MM-DD
        description: input.descricao || 'Cobrança',
        externalReference: `${input.customerId}-${input.cobrancaId}`,
        notificationEnabled: true,
      };

      console.log('[AsaasAdapter] Enviando para Asaas:', paymentPayload);

      const paymentResponse = await fetch(`${this.apiBaseUrl}/payments`, {
        method: 'POST',
        headers: {
          'access_token': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentPayload),
      });

      const paymentData = await paymentResponse.json();

      if (!paymentResponse.ok) {
        console.error('[AsaasAdapter] Erro ao criar payment:', paymentData);
        throw new Error(
          `Asaas retornou ${paymentResponse.status}: ${
            paymentData.errors?.[0]?.description ||
            paymentData.message ||
            'Erro desconhecido'
          }`
        );
      }

      const payment = paymentData;

      console.log('[AsaasAdapter] Payment criado com sucesso:', {
        paymentId: payment.id,
        status: payment.status,
        invoiceUrl: payment.invoiceUrl,
      });

      let pixPayload = null;
      try {
        if (payment.billingType === 'PIX' && payment.status === 'PENDING') {
          const pixResponse = await fetch(
            `${this.apiBaseUrl}/payments/${payment.id}/pixQrCode`,
            {
              method: 'GET',
              headers: { 'access_token': this.apiKey },
            }
          );

          if (pixResponse.ok) {
            const pixData = await pixResponse.json();
            pixPayload = pixData.payload;
            console.log('[AsaasAdapter] ✅ Pix Copia e Cola obtido');
          } else {
            console.warn('[AsaasAdapter] ⚠️ Pix não disponível ainda (status:', pixResponse.status + ')');
          }
        }
      } catch (pixErr) {
        console.warn('[AsaasAdapter] ⚠️ Erro ao obter Pix QR Code:', pixErr.message);
      }

      const invoiceUrl = payment.invoiceUrl;

      console.log('[AsaasAdapter] Salvando no banco...');

      await pool.query(
        `UPDATE cobrancas
         SET checkout_url = $1, pix_copia_cola = $2
         WHERE id = $3`,
        [invoiceUrl, pixPayload, input.cobrancaId]
      );

      console.log('[AsaasAdapter] ✅ Cobrança salva no banco com sucesso');

      return {
        checkoutUrl: invoiceUrl,
        paymentId: payment.id,
        provider: 'asaas',
        pixPayload: pixPayload,
        status: payment.status,
      };

    } catch (err) {
      console.error('[AsaasAdapter.createCheckout] ERRO FATAL:', err);
      throw new Error(`Erro ao criar pagamento Asaas: ${err.message}`);
    }
  }

  /**
   * Obter ou criar customer no Asaas (usado no fluxo manual antigo)
   */
  async getOrCreateCustomer(internalCustomerId) {
    try {
      console.log('[AsaasAdapter] Buscando customer:', internalCustomerId);

      const buscarResponse = await fetch(
        `${this.apiBaseUrl}/customers?externalReference=${internalCustomerId}`,
        {
          method: 'GET',
          headers: { 'access_token': this.apiKey },
        }
      );

      if (buscarResponse.ok) {
        const data = await buscarResponse.json();
        if (data.data && data.data.length > 0) {
          console.log('[AsaasAdapter] ✅ Customer existente encontrado:', data.data[0].id);
          return data.data[0].id;
        }
      }

      console.log('[AsaasAdapter] Customer não existe, criando novo...');

      const criarResponse = await fetch(`${this.apiBaseUrl}/customers`, {
        method: 'POST',
        headers: {
          'access_token': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: `Cliente ${internalCustomerId}`,
          externalReference: String(internalCustomerId),
          notificationByEmail: true,
        }),
      });

      if (!criarResponse.ok) {
        const errorData = await criarResponse.json();
        throw new Error(
          `Falha ao criar customer: ${
            errorData.errors?.[0]?.description ||
            errorData.message ||
            'Erro desconhecido'
          }`
        );
      }

      const customer = await criarResponse.json();
      console.log('[AsaasAdapter] ✅ Customer criado:', customer.id);
      return customer.id;

    } catch (err) {
      console.error('[AsaasAdapter.getOrCreateCustomer] Erro:', err);
      throw err;
    }
  }

  /**
   * Cria (ou reaproveita) um customer no Asaas e uma ASSINATURA recorrente.
   */
  async createCustomerAndSubscription({ clienteId, nome, telefone, cpfCnpj, valorMensalidade, diaVencimento, descricao }) {
    try {
      // 1. cria o customer, já vinculando ao nosso clienteId interno
      const customerResp = await fetch(`${this.apiBaseUrl}/customers`, {
        method: 'POST',
        headers: {
          'access_token': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: nome,
          mobilePhone: telefone ? telefone.replace(/\D/g, '') : undefined,
          cpfCnpj: cpfCnpj,
          externalReference: String(clienteId),
        }),
      });
      const customerData = await customerResp.json();
      if (!customerResp.ok) {
        throw new Error(customerData.errors?.[0]?.description || 'Falha ao criar customer no Asaas.');
      }

      // 2. calcula a próxima data de vencimento (dia fixo até 28, evita bug em fevereiro)
      const hoje = new Date();
      const diaSeguro = Math.min(diaVencimento, 28);
      let proximoVencimento = new Date(hoje.getFullYear(), hoje.getMonth(), diaSeguro);
      if (proximoVencimento <= hoje) {
        proximoVencimento = new Date(hoje.getFullYear(), hoje.getMonth() + 1, diaSeguro);
      }
      const nextDueDate = proximoVencimento.toISOString().split('T')[0];

      // 3. cria a assinatura — Asaas passa a gerar cobranças automaticamente
      const subResp = await fetch(`${this.apiBaseUrl}/subscriptions`, {
        method: 'POST',
        headers: {
          'access_token': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customer: customerData.id,
          billingType: 'UNDEFINED', // cliente escolhe Pix/Boleto/Cartão no link
          value: valorMensalidade,
          nextDueDate,
          cycle: 'MONTHLY',
          description: descricao || 'Mensalidade - Rastreamento Veicular',
          externalReference: String(clienteId),
        }),
      });
      const subData = await subResp.json();
      if (!subResp.ok) {
        throw new Error(subData.errors?.[0]?.description || 'Falha ao criar assinatura no Asaas.');
      }

      return {
        asaasCustomerId: customerData.id,
        asaasSubscriptionId: subData.id,
        proximoVencimento: nextDueDate,
      };
    } catch (err) {
      console.error('[AsaasAdapter.createCustomerAndSubscription] Erro:', err);
      throw err;
    }
  }

  /**
   * Processa eventos de SUBSCRIPTION vindos do webhook do Asaas.
   */
  async processSubscriptionWebhook(payload) {
    const { event, payment, subscription } = payload;

    // 👉 Evento de assinatura inativada (cliente cancelou, ou Asaas suspendeu por outro motivo)
    if (event === 'SUBSCRIPTION_INACTIVATED') {
      if (!subscription?.id) {
        return { success: false, message: 'Payload sem subscription.id' };
      }

      const { rows } = await pool.query(
        `UPDATE clientes SET subscription = $1 WHERE asaas_subscription_id = $2 RETURNING id, nome`,
        [JSON.stringify('inativa'), subscription.id]
      );

      if (rows.length === 0) {
        console.warn('[Asaas Webhook] Nenhum cliente local encontrado para subscription', subscription.id);
        return { success: false, message: 'Cliente não encontrado para esta assinatura.' };
      }

      console.warn(`[Asaas Webhook] ⚠️ Assinatura inativada: cliente "${rows[0].nome}" (ID #${rows[0].id}). Verifique manualmente.`);
      return { success: true, message: `Assinatura do cliente "${rows[0].nome}" marcada como inativa.` };
    }

    if (!payment?.id) {
      return { success: false, message: `Evento ${event} ignorado (sem payment.id, não tratado).` };
    }

    if (event === 'PAYMENT_CREATED') {
      const { rows } = await pool.query(
        `SELECT id FROM clientes WHERE asaas_customer_id = $1`,
        [payment.customer]
      );
      if (rows.length === 0) {
        console.warn('[Asaas Webhook] Cliente não encontrado para customer', payment.customer);
        return { success: false, message: 'Cliente não encontrado localmente.' };
      }
      const clienteId = rows[0].id;

      await pool.query(
        `INSERT INTO cobrancas (cliente_id, valor, descricao, status, vencimento, checkout_url, asaas_payment_id)
         VALUES ($1, $2, $3, 'PENDENTE', $4, $5, $6)
         ON CONFLICT (asaas_payment_id) DO NOTHING`,
        [clienteId, payment.value, payment.description, payment.dueDate, payment.invoiceUrl, payment.id]
      );

      return { success: true, message: 'Cobrança sincronizada.' };
    }

    if (event === 'PAYMENT_CONFIRMED' || event === 'PAYMENT_RECEIVED') {
      await pool.query(
        `UPDATE cobrancas SET status = 'PAGA' WHERE asaas_payment_id = $1 AND status != 'PAGA'`,
        [payment.id]
      );
      return { success: true, message: 'Cobrança marcada como paga.' };
    }

    return { success: true, message: `Evento ${event} ignorado (não tratado).` };
  }

  /**
   * Consultar dados de pagamento (para obter Pix atualizado)
   */
  async getPaymentDetails(paymentId) {
    try {
      console.log('[AsaasAdapter] Consultando payment:', paymentId);

      const response = await fetch(`${this.apiBaseUrl}/payments/${paymentId}`, {
        method: 'GET',
        headers: { 'access_token': this.apiKey },
      });

      if (!response.ok) {
        throw new Error(`Asaas retornou ${response.status}`);
      }

      const payment = await response.json();

      let pixPayload = null;
      if (payment.billingType === 'PIX') {
        try {
          const pixResponse = await fetch(
            `${this.apiBaseUrl}/payments/${paymentId}/pixQrCode`,
            {
              method: 'GET',
              headers: { 'access_token': this.apiKey },
            }
          );

          if (pixResponse.ok) {
            const pixData = await pixResponse.json();
            pixPayload = pixData.payload;
          }
        } catch (pixErr) {
          console.warn('[AsaasAdapter] Falha ao obter Pix atualizado');
        }
      }

      return {
        id: payment.id,
        status: payment.status,
        value: payment.value,
        invoiceUrl: payment.invoiceUrl,
        billingType: payment.billingType,
        pixPayload: pixPayload,
      };

    } catch (err) {
      console.error('[AsaasAdapter.getPaymentDetails] Erro:', err);
      throw err;
    }
  }

  //Processar webhook do Asaas para cobrança AVULSA (fluxo manual antigo)
  async processWebhook(payload, headers) {
    try {
      const { event, payment } = payload;

      console.log('[AsaasAdapter.processWebhook] Webhook recebido:', {
        event,
        paymentId: payment?.id,
        status: payment?.status,
      });

      if (!payment?.id || !payment?.externalReference) {
        return { success: false, message: 'Payload inválido', provider: 'asaas' };
      }

      const partes = payment.externalReference.split('-');
      const cobrancaId = parseInt(partes[partes.length - 1], 10);

      if (isNaN(cobrancaId)) {
        return { success: false, message: 'CobrancaId inválido', provider: 'asaas' };
      }

      if (event === 'payment_confirmed' || payment.status === 'CONFIRMED') {
        await pool.query(
          `UPDATE cobrancas SET status = 'PAGA' WHERE id = $1 AND status != 'PAGA'`,
          [cobrancaId]
        );

        console.log(`[AsaasAdapter] ✅ Cobrança ${cobrancaId} marcada como PAGA`);

        return {
          success: true,
          cobrancaId,
          status: 'PAGA',
          message: 'Cobrança confirmada',
          provider: 'asaas',
        };
      }

      return {
        success: true,
        cobrancaId,
        status: payment.status,
        message: `Event: ${event}`,
        provider: 'asaas',
      };

    } catch (err) {
      console.error('[AsaasAdapter.processWebhook] Erro:', err);
      return {
        success: false,
        message: `Erro ao processar webhook: ${err.message}`,
        provider: 'asaas',
      };
    }
  }
/**
 * NOVO MÉTODO PARA ADICIONAR NO AsaasAdapter.js
 */

  /**
   * Cria APENAS uma nova assinatura para um customer que JÁ EXISTE no Asaas.
   * Usado quando a assinatura anterior foi cancelada/deletada e precisa recriar do zero.
   */
  async criarNovaSubscription({ customerId, valorMensalidade, diaVencimento, descricao }) {
    try {
      console.log('[AsaasAdapter] Criando nova assinatura para customer existente:', customerId);

      // Calcula a próxima data de vencimento (dia fixo até 28, evita bug em fevereiro)
      const hoje = new Date();
      const diaSeguro = Math.min(diaVencimento, 28);
      let proximoVencimento = new Date(hoje.getFullYear(), hoje.getMonth(), diaSeguro);
      if (proximoVencimento <= hoje) {
        proximoVencimento = new Date(hoje.getFullYear(), hoje.getMonth() + 1, diaSeguro);
      }
      const nextDueDate = proximoVencimento.toISOString().split('T')[0];

      const subResp = await fetch(`${this.apiBaseUrl}/subscriptions`, {
        method: 'POST',
        headers: {
          'access_token': this.apiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customer: customerId,
          billingType: 'UNDEFINED',
          value: valorMensalidade,
          nextDueDate,
          cycle: 'MONTHLY',
          description: descricao || 'Mensalidade - Reativação',
        }),
      });

      const subData = await subResp.json();
      if (!subResp.ok) {
        throw new Error(subData.errors?.[0]?.description || 'Falha ao criar nova assinatura no Asaas.');
      }

      console.log('[AsaasAdapter] ✅ Nova assinatura criada:', subData.id);

      return {
        asaasSubscriptionId: subData.id,
        proximoVencimento: nextDueDate,
      };
    } catch (err) {
      console.error('[AsaasAdapter.criarNovaSubscription] Erro:', err);
      throw err;
    }
  }
  /**
   * ==========================================
   * MÉTODOS DE SEGURANÇA E SINCRONIZAÇÃO
   * ==========================================
   */

  /**
   * Cancela uma assinatura recorrente no Asaas.
   */
  async cancelarSubscription(subscriptionId) {
  try {
    console.log('[AsaasAdapter] Cancelando assinatura:', subscriptionId);
    const response = await fetch(`${this.apiBaseUrl}/subscriptions/${subscriptionId}`, {
      method: 'DELETE',
      headers: {
        'access_token': this.apiKey
      }
    });

    if (!response.ok) {
      let errorMessage = 'Erro ao cancelar assinatura no Asaas';
      try {
        const data = await response.json();
        errorMessage = data.errors?.[0]?.description || data.message || errorMessage;
      } catch {
        errorMessage = `Erro HTTP ${response.status}`;
      }
      throw new Error(errorMessage);
    }

    try {
      await response.json();
    } catch {
      console.log('[AsaasAdapter] ℹ️ Resposta vazia (esperado para DELETE)');
    }

    console.log('[AsaasAdapter] ✅ Assinatura cancelada com sucesso.');
    return true;
  } catch (err) {
    console.error('[AsaasAdapter.cancelarSubscription] Erro:', err);
    throw err;
  }
}

  /**
   * Reativa uma assinatura recorrente que foi cancelada no Asaas.
   * 🔄 Usa PUT com status='ACTIVE' para reativar.
   */
  async reativarSubscription(subscriptionId) {
    try {
      console.log('[AsaasAdapter] Reativando assinatura:', subscriptionId);
      const response = await fetch(`${this.apiBaseUrl}/subscriptions/${subscriptionId}`, {
        method: 'PUT',
        headers: {
          'access_token': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          status: 'ACTIVE'
        })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.errors?.[0]?.description || 'Erro ao reativar assinatura no Asaas');
      }
      console.log('[AsaasAdapter] ✅ Assinatura reativada com sucesso.');
      return true;
    } catch (err) {
      console.error('[AsaasAdapter.reativarSubscription] Erro:', err);
      throw err;
    }
  }

  /**
   * Atualiza os dados pessoais do customer no Asaas.
   * 📝 Usa POST para atualizar dados (nome, telefone, cpf)
   */
  async atualizarCustomer(customerId, { nome, telefone, cpfCnpj }) {
    try {
      console.log('[AsaasAdapter] Atualizando customer:', customerId);
      const body = {};
      if (nome) body.name = nome;
      if (telefone) body.mobilePhone = telefone.replace(/\D/g, ''); // Garante só números
      if (cpfCnpj) body.cpfCnpj = cpfCnpj.replace(/\D/g, ''); // Garante só números

      if (Object.keys(body).length === 0) return; // Nada a atualizar

      // Asaas utiliza POST para atualizar dados de customer
      const response = await fetch(`${this.apiBaseUrl}/customers/${customerId}`, {
        method: 'POST',
        headers: {
          'access_token': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.errors?.[0]?.description || 'Erro ao atualizar customer no Asaas');
      }
      console.log('[AsaasAdapter] ✅ Customer atualizado com sucesso.');
      return true;
    } catch (err) {
      console.error('[AsaasAdapter.atualizarCustomer] Erro:', err);
      throw err;
    }
  }

  /**
   * Atualiza valor ou vencimento da assinatura recorrente no Asaas.
   * 📝 Usa POST para atualizar dados (valor, data)
   */
  async atualizarSubscription(subscriptionId, { valorMensalidade, diaVencimento }) {
    try {
      console.log('[AsaasAdapter] Atualizando assinatura:', subscriptionId);
      const body = {};
      if (valorMensalidade) body.value = parseFloat(valorMensalidade);

      if (diaVencimento) {
        const hoje = new Date();
        const diaSeguro = Math.min(diaVencimento, 28);
        let proximoVencimento = new Date(hoje.getFullYear(), hoje.getMonth(), diaSeguro);
        if (proximoVencimento <= hoje) {
          proximoVencimento = new Date(hoje.getFullYear(), hoje.getMonth() + 1, diaSeguro);
        }
        body.nextDueDate = proximoVencimento.toISOString().split('T')[0];
      }

      if (Object.keys(body).length === 0) return;

      // Asaas utiliza POST para atualizar dados de subscription
      const response = await fetch(`${this.apiBaseUrl}/subscriptions/${subscriptionId}`, {
        method: 'POST',
        headers: {
          'access_token': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.errors?.[0]?.description || 'Erro ao atualizar assinatura no Asaas');
      }
      console.log('[AsaasAdapter] ✅ Assinatura atualizada com sucesso.');
      return true;
    } catch (err) {
      console.error('[AsaasAdapter.atualizarSubscription] Erro:', err);
      throw err;
    }
  }

  /**
   * Confirma o recebimento de uma cobrança em dinheiro (Baixa Manual)
   * O Asaas marca como paga, não cobra taxa e não adiciona saldo.
   */
  async receberPagamentoManual(paymentId, valor, dataPagamento) {
    try {
      console.log('[AsaasAdapter] Realizando baixa manual da cobrança:', paymentId);
      
      const response = await fetch(`${this.apiBaseUrl}/payments/${paymentId}/receiveInCash`, {
        method: 'POST',
        headers: {
          'access_token': this.apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          paymentDate: dataPagamento,
          value: parseFloat(valor),
          notifyCustomer: false // Não avisa o cliente para evitar confusão
        })
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.errors?.[0]?.description || 'Erro ao realizar baixa manual no Asaas');
      }

      console.log('[AsaasAdapter] ✅ Baixa manual realizada com sucesso no Asaas.');
      return true;
    } catch (err) {
      console.error('[AsaasAdapter.receberPagamentoManual] Erro:', err);
      throw err;
    }
  }

  /**
   * Validar configuração
   */
  async validate() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/accounts`, {
        method: 'GET',
        headers: { 'access_token': this.apiKey },
      });

      if (response.ok) {
        const account = await response.json();
        return {
          valid: true,
          message: `Asaas conectado (${account.name || 'Conta'}) - ${this.isSandbox ? 'SANDBOX' : 'PRODUÇÃO'}`,
        };
      }

      return { valid: false, message: `Asaas retornou ${response.status}` };
    } catch (err) {
      console.error('[AsaasAdapter.validate] Erro:', err);
      return { valid: false, message: `Erro ao validar: ${err.message}` };
    }
  }

  getProviderName() {
    return 'Asaas';
  }
}
