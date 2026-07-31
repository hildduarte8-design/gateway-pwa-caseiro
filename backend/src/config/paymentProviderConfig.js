/**
 * ============================================
 * PAYMENT PROVIDER CONFIGURATION
 * ============================================
 */

export const paymentProviderConfig = {
  activeProvider: 'asaas',
  description: 'Payment Provider: ASAAS (Mercado Pago removido)',
};

/**
 * Helper: Verifica se Asaas está ativo
 */
export function isAsaasActive() {
  return true;
}

/**
 * Helper: Status do sistema
 */
export function getPaymentProviderStatus() {
  return {
    active: 'asaas',
    asaasStatus: 'ATIVO',
    timestamp: new Date().toISOString(),
  };
}

export default paymentProviderConfig;
