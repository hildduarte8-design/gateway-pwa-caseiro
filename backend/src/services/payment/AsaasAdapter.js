/**
 * ============================================
 * ASAAS ADAPTER
 * Implementação do Payment Adapter para Asaas
 * ============================================
 * Shell de integração pronto para desenvolvimento.
 * Será preenchido após validação de requisitos da API Asaas.
 */

import { pool } from '../../../db.js'; // Ajuste o caminho se o db.js estiver em outro lugar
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
    this.apiBaseUrl = 'https://api.asaas.com/v3'; // URL da API Asaas
  }

  /**
   * Criar checkout/pagamento via Asaas
   */
  async createCheckout(input) {
    try {
      console.warn(
        '[AsaasAdapter.createCheckout] ⚠️ Em desenvolvimento. ' +
        'Asaas ainda não está totalmente integrado.'
      );

      throw new Error(
        'Asaas adapter ainda está em desenvolvimento. ' +
        'Use Mercado Pago por enquanto (desative a feature flag no .env).'
      );

      /*
      // Exemplo de como será no futuro:
      const response = await fetch(`${this.apiBaseUrl}/payments`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customer: { id: `customer-${input.customerId}` },
          value: input.valor,
          dueDate: new Date().toISOString().split('T')[0],
          description: input.descricao || 'Cobrança',
          externalReference: `${input.customerId}-${input.cobrancaId}`,
          notificationSettings: {
            whatsapp: true, // Habilitar notificações WhatsApp nativas
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Asaas API retornou ${response.status}`);
      }

      const payment = await response.json();

      // Salvar URL de checkout no banco
      await pool.query(
        `UPDATE cobrancas SET checkout_url = $1 WHERE id = $2`,
        [payment.invoiceUrl, input.cobrancaId]
      );

      return {
        checkoutUrl: payment.invoiceUrl,
        preferenceId: payment.id,
        provider: 'asaas',
      };
      */
    } catch (err) {
      console.error('[AsaasAdapter.createCheckout]', err);
      throw new Error(`Erro ao criar pagamento Asaas: ${err.message}`);
    }
  }

  /**
   * Processar webhook do Asaas
   */
  async processWebhook(payload, headers) {
    try {
      console.warn(
        '[AsaasAdapter.processWebhook] ⚠️ Em desenvolvimento. ' +
        'Webhook handler ainda não implementado.'
      );

      return {
        success: false,
        message: 'Asaas adapter ainda está em desenvolvimento',
        provider: 'asaas',
      };

      /*
      // Exemplo de como será no futuro:
      const { event, payment } = payload;

      // Validar assinatura HMAC
      if (!this.validateWebhookSignature(payload, headers['x-webhook-signature'])) {
        return { success: false, message: 'Assinatura inválida', provider: 'asaas' };
      }

      if (event === 'payment_received') {
        const cobrancaId = this.extractCobrancaIdFromReference(payment.externalReference);
        await pool.query(
          `UPDATE cobrancas SET status = 'PAGA' WHERE id = $1 AND status != 'PAGA'`,
          [cobrancaId]
        );
        return { success: true, cobrancaId, status: 'PAGA', provider: 'asaas' };
      }
      */
    } catch (err) {
      console.error('[AsaasAdapter.processWebhook]', err);
      return {
        success: false,
        message: `Erro ao processar webhook: ${err.message}`,
        provider: 'asaas',
      };
    }
  }

  /**
   * Validar configuração do adapter
   */
  async validate() {
    try {
      return {
        valid: false,
        message: 'Asaas adapter ainda está em desenvolvimento',
      };

      /*
      const response = await fetch(`${this.apiBaseUrl}/customers`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
        },
      });

      if (response.ok) {
        return { valid: true, message: 'Asaas conectado e funcional' };
      }

      return { valid: false, message: `Asaas retornou ${response.status}` };
      */
    } catch (err) {
      console.error('[AsaasAdapter.validate]', err);
      return {
        valid: false,
        message: `Erro ao validar: ${err.message}`,
      };
    }
  }

  getProviderName() {
    return 'Asaas';
  }

  /*
  // Helpers futuros:
  extractCobrancaIdFromReference(externalReference) {
    const partes = externalReference.split('-');
    return parseInt(partes[partes.length - 1], 10);
  }

  validateWebhookSignature(payload, signature) {
    return true;
  }
  */
}
