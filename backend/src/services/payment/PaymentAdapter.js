/**
 * ============================================
 * PAYMENT ADAPTER INTERFACE (Base Class)
 * Strategy Pattern para abstrair provedor de pagamentos
 * ============================================
 * * Este arquivo define o contrato que TODOS os adapters devem seguir.
 * Permite trocar MP ↔ Asaas sem refatorar rotas no server.js
 */

/**
 * @typedef {Object} CreateCheckoutInput
 * @property {number} customerId
 * @property {number} cobrancaId
 * @property {number} valor
 * @property {string} [descricao]
 * @property {string} frontendUrl - URL do frontend para retorno pós-pagamento
 */

/**
 * @typedef {Object} CheckoutResult
 * @property {string} checkoutUrl
 * @property {string} preferenceId - ID no provider (MP: preference_id, Asaas: payment_id)
 * @property {'mercado_pago' | 'asaas'} provider
 */

/**
 * @typedef {Object} WebhookPayload
 * @property {string} type
 * @property {Object} data
 */

/**
 * @typedef {Object} ProcessWebhookResult
 * @property {boolean} success
 * @property {number} [cobrancaId]
 * @property {string} [status] - 'PAGA', 'PENDENTE', etc.
 * @property {string} [message]
 * @property {'mercado_pago' | 'asaas'} provider
 */

/**
 * Classe base que atua como a Interface do contrato.
 * Todos os conectores (Adapters) vão estender essa classe.
 */
export class PaymentAdapter {
  
  /**
   * Criar um checkout/preferência de pagamento
   * @param {CreateCheckoutInput} input
   * @returns {Promise<CheckoutResult>}
   */
  async createCheckout(input) {
    throw new Error("O método createCheckout() precisa ser implementado pelo Adapter.");
  }

  /**
   * Processar webhook recebido do provider
   * @param {WebhookPayload} payload
   * @param {Object} headers
   * @returns {Promise<ProcessWebhookResult>}
   */
  async processWebhook(payload, headers) {
    throw new Error("O método processWebhook() precisa ser implementado pelo Adapter.");
  }

  /**
   * Validar se a configuração do adapter está OK (tokens presentes, etc.)
   * @returns {Promise<{valid: boolean, message?: string}>}
   */
  async validate() {
    throw new Error("O método validate() precisa ser implementado pelo Adapter.");
  }

  /**
   * Retornar nome do provider para logs/debug
   * @returns {string}
   */
  getProviderName() {
    throw new Error("O método getProviderName() precisa ser implementado pelo Adapter.");
  }
}