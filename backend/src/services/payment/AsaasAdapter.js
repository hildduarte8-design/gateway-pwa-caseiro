/**
 * ============================================
 * ASAAS ADAPTER - VERSÃO FUNCIONAL
 * Implementação completa do Payment Adapter para Asaas
 * ============================================
 * Sandbox: https://sandbox.asaas.com/v3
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
    // Detecta automaticamente se é Sandbox ou Produção pela key
    this.apiBaseUrl = apiKey.includes('sandbox') 
      ? 'https://sandbox.asaas.com/v3'
      : 'https://api.asaas.com/v3';
    
    console.log(`[AsaasAdapter] Inicializado com URL: ${this.apiBaseUrl}`);
  }

  /**
   * Criar cobrança via Asaas
   * @param {Object} input - { customerId, cobrancaId, valor, descricao, vencimento, frontendUrl }
   */
  async createCheckout(input) {
    try {
      console.log('[AsaasAdapter.createCheckout] Iniciando criação de cobrança...', {
        customerId: input.customerId,
        cobrancaId: input.cobrancaId,
        valor: input.valor,
      });

      // 1. Criar ou obter customer no Asaas
      const customerId = await this.getOrCreateCustomer(input.customerId);

      // 2. Criar payment (cobrança)
      const paymentResponse = await fetch(`${this.apiBaseUrl}/payments`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customer: customerId,
          billingType: 'PIX', // Pix como padrão (menor taxa)
          value: parseFloat(String(input.valor)),
          dueDate: input.vencimento, // Formato: YYYY-MM-DD
          description: input.descricao || 'Cobrança',
          externalReference: `${input.customerId}-${input.cobrancaId}`,
          notificationEnabled: true,
        }),
      });

      if (!paymentResponse.ok) {
        const errorData = await paymentResponse.json();
        console.error('[AsaasAdapter] Erro ao criar payment:', errorData);
        throw new Error(`Asaas retornou ${paymentResponse.status}: ${errorData.errors?.[0]?.description || 'Erro desconhecido'}`);
      }

      const payment = await paymentResponse.json();

      console.log('[AsaasAdapter] Payment criado com sucesso:', {
        paymentId: payment.id,
        status: payment.status,
      });

      // 3. Se Pix, obter QR Code e Copia e Cola
      let pixQrCode = null;
      let pixPayload = null;

      if (payment.billingType === 'PIX' && payment.status === 'PENDING') {
        try {
          const pixResponse = await fetch(`${this.apiBaseUrl}/payments/${payment.id}/pixQrCode`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${this.apiKey}`,
            },
          });

          if (pixResponse.ok) {
            const pixData = await pixResponse.json();
            pixQrCode = pixData.qrCode;
            pixPayload = pixData.payload; // ← Copia e Cola
            console.log('[AsaasAdapter] Pix Copia e Cola obtido');
          }
        } catch (pixErr) {
          console.warn('[AsaasAdapter] Aviso ao obter Pix QR Code:', pixErr.message);
        }
      }

      // 4. Salvar no banco de dados
      const invoiceUrl = payment.invoiceUrl || `${this.apiBaseUrl.replace('/v3', '')}/i/${payment.id}`;
      
      await pool.query(
        `UPDATE cobrancas 
         SET checkout_url = $1, pix_copia_cola = $2 
         WHERE id = $3`,
        [invoiceUrl, pixPayload, input.cobrancaId]
      );

      console.log('[AsaasAdapter] Cobrança salva no banco');

      return {
        checkoutUrl: invoiceUrl,
        paymentId: payment.id,
        provider: 'asaas',
        pixPayload: pixPayload,
        status: payment.status,
      };

    } catch (err) {
      console.error('[AsaasAdapter.createCheckout] Erro:', err);
      throw new Error(`Erro ao criar pagamento Asaas: ${err.message}`);
    }
  }

  /**
   * Obter ou criar customer no Asaas
   */
  async getOrCreateCustomer(internalCustomerId) {
    try {
      // Tenta buscar customer existente
      const buscarResponse = await fetch(
        `${this.apiBaseUrl}/customers?externalReference=${internalCustomerId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
          },
        }
      );

      if (buscarResponse.ok) {
        const data = await buscarResponse.json();
        if (data.data && data.data.length > 0) {
          console.log('[AsaasAdapter] Customer existente encontrado:', data.data[0].id);
          return data.data[0].id;
        }
      }

      // Se não existe, cria um novo
      const criarResponse = await fetch(`${this.apiBaseUrl}/customers`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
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
        throw new Error(`Falha ao criar customer: ${errorData.errors?.[0]?.description || 'Erro desconhecido'}`);
      }

      const customer = await criarResponse.json();
      console.log('[AsaasAdapter] Customer criado:', customer.id);
      return customer.id;

    } catch (err) {
      console.error('[AsaasAdapter.getOrCreateCustomer] Erro:', err);
      throw err;
    }
  }

  /**
   * Consultar dados de pagamento (para obter Pix atualizado)
   */
  async getPaymentDetails(paymentId) {
    try {
      const response = await fetch(`${this.apiBaseUrl}/payments/${paymentId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Asaas retornou ${response.status}`);
      }

      const payment = await response.json();

      // Se Pix, tentar obter o payload atualizado
      let pixPayload = null;
      if (payment.billingType === 'PIX') {
        try {
          const pixResponse = await fetch(`${this.apiBaseUrl}/payments/${paymentId}/pixQrCode`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${this.apiKey}`,
            },
          });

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

  /**
   * Processar webhook do Asaas
   */
  async processWebhook(payload, headers) {
    try {
      const { event, payment } = payload;

      console.log('[AsaasAdapter.processWebhook] Webhook recebido:', {
        event,
        paymentId: payment?.id,
        status: payment?.status,
      });

      if (!payment?.id || !payment?.externalReference) {
        return {
          success: false,
          message: 'Payload inválido',
          provider: 'asaas',
        };
      }

      // Extrair cobrancaId da referência externa
      const partes = payment.externalReference.split('-');
      const cobrancaId = parseInt(partes[partes.length - 1], 10);

      if (isNaN(cobrancaId)) {
        return {
          success: false,
          message: 'CobrancaId inválido',
          provider: 'asaas',
        };
      }

      // Processar por evento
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
   * Validar configuração
   */
  async validate() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/accounts`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });

      if (response.ok) {
        const account = await response.json();
        return {
          valid: true,
          message: `Asaas conectado (${account.name || 'Conta'})`,
        };
      }

      return {
        valid: false,
        message: `Asaas retornou ${response.status}`,
      };
    } catch (err) {
      console.error('[AsaasAdapter.validate] Erro:', err);
      return {
        valid: false,
        message: `Erro ao validar: ${err.message}`,
      };
    }
  }

  getProviderName() {
    return 'Asaas';
  }
}