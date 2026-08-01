/**
 * ============================================
 * PAYMENT ADAPTER FACTORY
 * Factory Pattern para instanciar o adapter Asaas
 * ============================================
 * Centraliza a instanciação do adapter.
 * Reduz acoplamento — rotas não precisam saber qual adapter usar.
 */

import { AsaasAdapter } from './AsaasAdapter.js';

/**
 * Singleton — cria adapter uma única vez e reutiliza
 * Evita reinicializar a classe a cada requisição
 */
let cachedAdapter = null;

/**
 * Factory: Instancia adapter Asaas
 */
export function getPaymentAdapter() {
  if (cachedAdapter) {
    return cachedAdapter;
  }

  console.log('[PAYMENT FACTORY] Instanciando adapter: ASAAS');

  const asaasKey = process.env.ASAAS_API_KEY;
  if (!asaasKey) {
    throw new Error(
      '[PAYMENT FACTORY] ASAAS_API_KEY não está configurado no .env.'
    );
  }

  cachedAdapter = new AsaasAdapter(asaasKey);
  return cachedAdapter;
}

/**
 * Invalidar cache (útil para testes ou reload de config)
 */
export function invalidateAdapterCache() {
  cachedAdapter = null;
  console.log('[PAYMENT FACTORY] Cache de adapter invalidado');
}

/**
 * Helper: Obter nome do provider ativo
 */
export function getActiveProviderName() {
  const adapter = getPaymentAdapter();
  return adapter.getProviderName();
}

/**
 * Helper: Validar adapter (útil em healthcheck)
 */
export async function validatePaymentAdapter() {
  try {
    const adapter = getPaymentAdapter();
    const validation = await adapter.validate();
    return {
      valid: validation.valid,
      provider: adapter.getProviderName(),
      message: validation.message,
    };
  } catch (err) {
    return {
      valid: false,
      provider: 'Unknown',
      message: `Erro ao validar adapter: ${err.message}`,
    };
  }
}
