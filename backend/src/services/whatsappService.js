import { env } from '../config/env.js';

const BASE_URL = `https://graph.facebook.com/${env.whatsappApiVersion}/${env.whatsappPhoneNumberId}/messages`;

function formatPhoneNumber(telefone) {
  const digits = telefone.replace(/\D/g, '');
  return digits.startsWith('55') ? digits : `55${digits}`;
}

async function sendTemplateMessage(telefone, templateName, params, languageCode = 'pt_BR') {
  const to = formatPhoneNumber(telefone);

  const payload = {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: templateName,
      language: { code: languageCode },
      components: params.length
        ? [{ type: 'body', parameters: params.map((p) => ({ type: 'text', text: String(p) })) }]
        : [],
    },
  };

  try {
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.whatsappToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(`[WhatsApp] Erro ao enviar (${templateName}):`, JSON.stringify(data));
      return { success: false, error: data };
    }

    console.log(`[WhatsApp] Enviado (${templateName}) para ${to} — id: ${data.messages?.[0]?.id}`);
    return { success: true, data };
  } catch (err) {
    console.error(`[WhatsApp] Falha de rede ao enviar (${templateName}):`, err.message);
    return { success: false, error: err.message };
  }
}

function formatMoeda(valor) {
  return Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatData(data) {
  return new Date(data).toLocaleDateString('pt-BR', { timeZone: 'UTC' });
}

// Teste com o template padrão da Meta (sem parâmetros, idioma en_US)
export async function enviarTesteHelloWorld(telefone) {
  return sendTemplateMessage(telefone, 'hello_world', [], 'en_US');
}

export async function notificarNovaCobranca(cliente, cobranca) {
  return sendTemplateMessage(cliente.telefone, 'nova_cobranca', [
    cliente.nome,
    formatMoeda(cobranca.valor),
    formatData(cobranca.vencimento),
    cobranca.checkoutUrl,
  ]);
}

export async function notificarVencimentoProximo(cliente, cobranca) {
  return sendTemplateMessage(cliente.telefone, 'vencimento_proximo', [
    cliente.nome,
    formatMoeda(cobranca.valor),
    formatData(cobranca.vencimento),
    cobranca.checkoutUrl,
  ]);
}

export async function notificarCobrancaAtrasada(cliente, cobranca) {
  return sendTemplateMessage(cliente.telefone, 'cobranca_atrasada', [
    cliente.nome,
    formatMoeda(cobranca.valor),
    formatData(cobranca.vencimento),
    cobranca.checkoutUrl,
  ]);
}

export async function notificarPagamentoConfirmado(cliente, cobranca) {
  return sendTemplateMessage(cliente.telefone, 'pagamento_confirmado', [
    cliente.nome,
    formatMoeda(cobranca.valor),
  ]);
}
