/**
 * ============================================
 * MERCADO PAGO ADAPTER
 * Implementação do Payment Adapter para Mercado Pago
 * ============================================
 * * Refatora a lógica existente de gerar pagamento e webhook.
 * Pode ser hibernado via feature flag sem apagar histórico.
 */

import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';
import crypto from 'crypto';
import { pool } from '../../db.js'; // Ajuste este caminho se o seu db.js estiver em outro lugar
import { isMercadoPagoHibernated } from '../../config/paymentProviderConfig.js';
import { PaymentAdapter } from './PaymentAdapter.js';

export class MercadoPagoAdapter extends PaymentAdapter {
  constructor(accessToken, webhookSecret) {
    super();
    if (!accessToken) {
      throw new Error(
        '[MercadoPagoAdapter] Access token não fornecido. ' +
        'Configure MERCADO_PAGO_ACCESS_TOKEN no .env'
      );
    }
    
    // Precisamos do Secret para o Webhook
    if (!webhookSecret) {
      console.warn('[MercadoPagoAdapter] AVISO: MP_WEBHOOK_SECRET não configurado. Webhooks podem falhar.');
    }

    this.accessToken = accessToken;
    this.webhookSecret = webhookSecret;
    this.client = new MercadoPagoConfig({ accessToken });
  }

  /**
   * Criar checkout Mercado Pago (Preference)
   */
  async createCheckout(input) {
    if (isMercadoPagoHibernated()) {
      throw new Error(
        '[MercadoPagoAdapter] Mercado Pago está hibernado. ' +
        'Use Asaas para criar novos pagamentos. ' +
        'O histórico de MP permanece intacto para consultas.'
      );
    }

    try {
      const preference = new Preference(this.client);
      const result = await preference.create({
        body: {
          items: [
            {
              id: String(input.cobrancaId),
              title: input.descricao || 'Cobrança',
              unit_price: parseFloat(String(input.valor)),
              quantity: 1,
              currency_id: 'BRL',
            },
          ],
          back_urls: {
            success: `${input.frontendUrl}?status=success&cobrancaId=${input.cobrancaId}`,
            failure: `${input.frontendUrl}?status=failure&cobrancaId=${input.cobrancaId}`,
            pending: `${input.frontendUrl}?status=pending&cobrancaId=${input.cobrancaId}`,
          },
          auto_return: 'approved',
          external_reference: `${input.customerId}-${input.cobrancaId}`,
        },
      });

      if (!result.id || !result.init_point) {
        throw new Error('Resposta inválida do Mercado Pago');
      }

      // Salva URL de checkout no banco
      await pool.query(
        `UPDATE cobrancas SET checkout_url = $1 WHERE id = $2`,
        [result.init_point, input.cobrancaId]
      );

      return {
        checkoutUrl: result.init_point,
        preferenceId: result.id,
        provider: 'mercado_pago',
      };
    } catch (err) {
      console.error('[MercadoPagoAdapter.createCheckout]', err);
      throw new Error(`Erro ao criar checkout Mercado Pago: ${err.message}`);
    }
  }

  /**
   * Processar webhook do Mercado Pago
   */
  async processWebhook(payload, headers) {
    // VALIDAÇÃO HMAC - Escudo Oficial
    if (!this.validateHmacSignature(headers, payload)) {
      console.error('[MercadoPagoAdapter.processWebhook] ❌ Assinatura HMAC inválida');
      return { success: false, message: 'Assinatura inválida', provider: 'mercado_pago' };
    }

    try {
      const { type, data } = payload;

      if (type !== 'payment' || !data?.id) {
        return { success: false, message: 'Webhook não é de pagamento ou ID ausente', provider: 'mercado_pago' };
      }

      // Consulta a API do MP para ver se o pagamento é real
      const payment = new Payment(this.client);
      const paymentInfo = await payment.get({ id: String(data.id) });

      const status = paymentInfo.status;
      const externalReference = paymentInfo.external_reference;

      if (!externalReference) {
        return { success: false, message: 'Pagamento sem referência externa', provider: 'mercado_pago' };
      }

      const partes = externalReference.split('-');
      const cobrancaId = parseInt(partes[partes.length - 1], 10);

      if (isNaN(cobrancaId)) {
        return { success: false, message: 'Cobranca ID inválido', provider: 'mercado_pago' };
      }

      // Se aprovado, liquida a fatura
      if (status === 'approved') {
        const resultado = await pool.query(
          `UPDATE cobrancas SET status = 'PAGA' WHERE id = $1 AND status != 'PAGA' RETURNING id`,
          [cobrancaId]
        );

        if (resultado.rowCount > 0) {
          console.log(`[MercadoPagoAdapter] ✅ Cobrança ${cobrancaId} PAGA (Ref: MP ${data.id})`);
          return { success: true, cobrancaId, status: 'PAGA', message: 'Cobrança liquidada', provider: 'mercado_pago' };
        }
      }

      return { success: true, cobrancaId, status, message: `Status recebido: ${status}`, provider: 'mercado_pago' };
      
    } catch (err) {
      console.error('[MercadoPagoAdapter.processWebhook] Erro ao processar:', err);
      return { success: false, message: `Erro ao processar: ${err.message}`, provider: 'mercado_pago' };
    }
  }

  /**
   * Validação Oficial HMAC SHA256 do Mercado Pago (Segura contra Timing Attack)
   */
  validateHmacSignature(headers, payload) {
    try {
        const signatureHeader = headers['x-signature'];
        const requestId = headers['x-request-id'];

        if (!signatureHeader || !requestId || !this.webhookSecret) return false;

        const parts = signatureHeader.split(',');
        let ts = '';
        let v1 = '';

        parts.forEach(part => {
            if (part.startsWith('ts=')) ts = part.replace('ts=', '');
            if (part.startsWith('v1=')) v1 = part.replace('v1=', '');
        });

        if (!ts || !v1) return false;

        const dataId = payload?.data?.id || payload?.id;
        if (!dataId) return false;

        const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;
        const hmac = crypto.createHmac('sha256', this.webhookSecret);
        hmac.update(manifest);
        const nossaAssinatura = hmac.digest('hex');

        // ✅ SEGURO: Bloqueia chaves de tamanho diferente imediatamente
        if (nossaAssinatura.length !== v1.length) {
            return false;
        }

        // ✅ SEGURO: Protege contra Timing Attack comparando o buffer inteiro
        return crypto.timingSafeEqual(
            Buffer.from(nossaAssinatura),
            Buffer.from(v1)
        );
    } catch (err) {
        console.error('[MercadoPagoAdapter.validateHmacSignature]', err);
        return false;
    }
  }

  async validate() {
      // Método simplificado para não consumir cota do MP à toa
      return { valid: !!this.accessToken, message: this.accessToken ? 'Token presente' : 'Token ausente' };
  }

  getProviderName() {
    return 'Mercado Pago';
  }
}
