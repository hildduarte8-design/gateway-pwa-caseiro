/**
 * ============================================
 * PAYMENT PROVIDER CONFIGURATION
 * Feature Flag: Mercado Pago (Hibernado) ↔ Asaas (Ativo)
 * ============================================
 * * Este arquivo centraliza a configuração do provedor de pagamentos.
 * Permite hibernar MP sem deletar histórico, migrando gradualmente para Asaas.
 * * Para mudar de provider em PRODUÇÃO:
 * 1. Render Dashboard → Variáveis de Ambiente
 * 2. PAYMENT_PROVIDER = 'asaas' (ou 'mercado_pago')
 * 3. Deploy automático via GitHub
 * */

/**
 * Detecta o provedor ativo a partir de variável de ambiente
 * PAYMENT_PROVIDER: 'mercado_pago' | 'asaas'
 * * Default: 'mercado_pago' (compatibilidade com setup existente)
 * * Valores inválidos causam erro explícito (evita silent failures)
 */
function getActiveProvider() {
  const provider = (process.env.PAYMENT_PROVIDER || 'mercado_pago').toLowerCase();
  
  if (provider !== 'mercado_pago' && provider !== 'asaas') {
    throw new Error(
      `[PAYMENT CONFIG] PAYMENT_PROVIDER inválido: "${provider}". ` +
      `Use "mercado_pago" ou "asaas". Verifique variáveis de ambiente no Render.`
    );
  }
  
  return provider;
}

/**
 * Configuração de hibernação por provider
 * - mercado_pago: HIBERNADO (aceita webhooks históricos, mas cria cobranças são bloqueadas)
 * - asaas: ATIVO (criação de novos pagamentos, webhooks, notificações)
 */
export const paymentProviderConfig = {
  activeProvider: getActiveProvider(),
  
 isHibernated: (provider) => {
  /**
   * ⚠️ DECISÃO TEMPORÁRIA (11/07/2026):
   * Hibernação do MP DESATIVADA temporariamente porque o Asaas
   * ainda não está pronto para produção (adapter é só um shell).
   * Isso é decisão de NEGÓCIO/ROADMAP, não afeta segurança
   * (HMAC, sanitização, auth, rate limiting continuam intactos).
   * TODO: Reativar (voltar para `provider === 'mercado_pago'`)
   * quando o AsaasAdapter estiver implementado e testado.
   */
  return false;
},
  },
  
  description: `Payment Provider: ${getActiveProvider().toUpperCase()} (hibernação MP desativada temporariamente)`,
};

/**
 * Helper: Verifica se Mercado Pago está hibernado
 * Use antes de criar novos pagamentos via MP
 */
export function isMercadoPagoHibernated() {
  return paymentProviderConfig.isHibernated('mercado_pago');
}

/**
 * Helper: Verifica se Asaas está ativo
 */
export function isAsaasActive() {
  return paymentProviderConfig.activeProvider === 'asaas';
}

/**
 * Helper: Simula o estado do sistema (útil para testes/debug)
 */
export function getPaymentProviderStatus() {
  return {
    active: paymentProviderConfig.activeProvider,
    mercadoPagoStatus: isMercadoPagoHibernated() ? 'HIBERNADO' : 'ATIVO',
    asaasStatus: isAsaasActive() ? 'ATIVO' : 'INATIVO',
    timestamp: new Date().toISOString(),
  };
}

export default paymentProviderConfig;
