/**
 * ============================================
 * PAYMENT ADAPTER FACTORY
 * Factory Pattern para instanciar o adapter correto
 * ============================================
 * Este factory centraliza a lógica de seleção de provider.
 * Reduz acoplamento — rotas não precisam saber qual adapter usar.
 */

import { MercadoPagoAdapter } from './MercadoPagoAdapter.js';
import { AsaasAdapter } from './AsaasAdapter.js';
import { paymentProviderConfig } from '../../config/paymentProviderConfig.js';

/**
 * Singleton — cria adapter uma única vez e reutiliza
 * Evita reinicializar a classe a cada requisição
 */
let cachedAdapter = null;

/**
 * Factory: Instancia adapter baseado em PAYMENT_PROVIDER
 */
export function getPaymentAdapter() {
  if (cachedAdapter) {
    return cachedAdapter;
  }

  const provider = paymentProviderConfig.activeProvider;

  console.log(`[PAYMENT FACTORY] Instanciando adapter: ${provider.toUpperCase()}`);

  if (provider === 'mercado_pago') {
    // Busca direto do process.env para garantir que pegue as chaves mais recentes
    const mpToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
    const mpWebhookSecret = process.env.MP_WEBHOOK_SECRET;

    if (!mpToken) {
      throw new Error(
        '[PAYMENT FACTORY] Mercado Pago selecionado mas ' +
        'MERCADO_PAGO_ACCESS_TOKEN não está configurado no .env.'
      );
    }

    cachedAdapter = new MercadoPagoAdapter(mpToken, mpWebhookSecret);
  } else if (provider === 'asaas') {
    const asaasKey = process.env.ASAAS_API_KEY;
    if (!asaasKey) {
      throw new Error(
        '[PAYMENT FACTORY] Asaas selecionado mas ' +
        'ASAAS_API_KEY não está configurado no .env.'
      );
    }

    cachedAdapter = new AsaasAdapter(asaasKey);
  } else {
    // Nunca deve chegar aqui (validado em paymentProviderConfig)
    throw new Error(`[PAYMENT FACTORY] Provider inválido: ${provider}`);
  }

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
