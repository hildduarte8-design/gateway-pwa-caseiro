// backend/src/schemas/subscriptionSchema.js
// Validação Zod para Web Push Subscription — CRÍTICO-03 Segurança

import { z } from 'zod';

/**
 * Schema Zod para validar subscriptions do Web Push
 * Previne:
 * - Formato inválido de subscription
 * - Tamanho excessivo (exploits)
 * - Tipos incorretos (null, undefined, array)
 * - Campos faltando (endpoint, auth, p256dh)
 * 
 * Referência: https://www.w3.org/TR/push-api/#pushsubscription-interface
 */

const subscriptionSchema = z.object({
  endpoint: z
    .string('Endpoint deve ser string')
    .url('Endpoint deve ser URL válida')
    .startsWith('https://', 'Endpoint deve usar HTTPS')
    .max(1000, 'Endpoint muito longo (máx 1000 caracteres)'),
  
  expirationTime: z
    .number('ExpirationTime deve ser número')
    .nullable()
    .optional(),
  
  keys: z.object({
    auth: z
      .string('Key auth deve ser string')
      .min(16, 'Key auth muito curta')
      .max(512, 'Key auth muito longa (máx 512)')
      .regex(/^[A-Za-z0-9_-]+$/, 'Key auth contém caracteres inválidos (deve ser base64url)'),
    
    p256dh: z
      .string('Key p256dh deve ser string')
      .min(32, 'Key p256dh muito curta')
      .max(512, 'Key p256dh muito longa (máx 512)')
      .regex(/^[A-Za-z0-9_-]+$/, 'Key p256dh contém caracteres inválidos (deve ser base64url)'),
  }, {
    errorMap: () => ({ message: 'Keys deve conter auth e p256dh como strings válidas' })
  }),
}).strict('Campos não reconhecidos na subscription'); // Rejeita campos extras

/**
 * Valida uma subscription e retorna resultado estruturado
 * 
 * @param {object} subscription - Objeto subscription a validar
 * @returns {object} { success: boolean, data?: object, error?: string }
 */
export function validarSubscription(subscription) {
  try {
    const validacao = subscriptionSchema.parse(subscription);
    return {
      success: true,
      data: validacao,
      error: null,
    };
  } catch (erro) {
    // Zod retorna erro estruturado — extrair mensagem legível
    const mensagem = erro.errors?.[0]?.message || erro.message || 'Subscription inválida';
    return {
      success: false,
      data: null,
      error: mensagem,
    };
  }
}

/**
 * Tipo TypeScript para subscription validada
 * Use em assinatura de funções que precisam garantir subscription válida
 */
export const SubscriptionValidadaType = z.infer<typeof subscriptionSchema>;

export default subscriptionSchema;
