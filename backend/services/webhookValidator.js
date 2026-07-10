import crypto from 'crypto';

/**
 * Valida a assinatura HMAC-SHA256 do webhook Mercado Pago
 * 
 * Mercado Pago envia:
 *   - x-request-id: ID único da requisição
 *   - x-timestamp: timestamp da requisição (unix em ms)
 *   - x-signature: assinatura HMAC-SHA256
 * 
 * @param {string} requestId - Valor do header x-request-id
 * @param {string} timestamp - Valor do header x-timestamp
 * @param {string} signature - Valor do header x-signature
 * @param {string} secretKey - Secret key (access token ou webhook secret)
 * @returns {boolean} true se assinatura é válida
 */
export function validarAssinaturaMercadoPago(requestId, timestamp, signature, secretKey) {
  if (!requestId || !timestamp || !signature || !secretKey) {
    console.warn('[WEBHOOK HMAC] Headers ausentes:', { requestId, timestamp, signature });
    return false;
  }

  try {
    // String a ser validada: "id|timestamp"
    const dataAssinada = `${requestId}|${timestamp}`;

    // Gerar HMAC-SHA256
    const hmac = crypto
      .createHmac('sha256', secretKey)
      .update(dataAssinada)
      .digest('hex');

    // Comparar com timing-safe (impede timing attacks)
    const valido = crypto.timingSafeEqual(Buffer.from(hmac), Buffer.from(signature));

    if (!valido) {
      console.warn('[WEBHOOK HMAC] Assinatura inválida!', {
        esperado: signature,
        calculado: hmac,
      });
    }

    return valido;
  } catch (err) {
    console.error('[WEBHOOK HMAC] Erro ao validar assinatura:', err);
    return false;
  }
}
