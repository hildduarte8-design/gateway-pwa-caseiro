/**
 * ============================================
 * CONFIGURAÇÃO DE VARIÁVEIS DE AMBIENTE
 * Versão atualizada com Payment Provider feature flag e Segurança
 * ============================================
 */

import 'dotenv/config';

// Variáveis obrigatórias (sempre necessárias)
const required = [
  'DATABASE_URL',
  'FRONTEND_URL',
  // Se você não usa notificações push ainda, pode comentar as linhas VAPID abaixo
  // 'VAPID_SUBJECT',
  // 'VAPID_PUBLIC_KEY',
  // 'VAPID_PRIVATE_KEY',
];

// Validar variáveis obrigatórias
for (const key of required) {
  if (!process.env[key]) {
    throw new Error(`Variável obrigatória ausente: ${key}`);
  }
}

// ============================================
// VALIDAR PAYMENT PROVIDER E CREDENCIAIS
// ============================================

const paymentProvider = (process.env.PAYMENT_PROVIDER || 'mercado_pago').toLowerCase();

if (paymentProvider !== 'mercado_pago' && paymentProvider !== 'asaas') {
  throw new Error(
    `PAYMENT_PROVIDER inválido: "${paymentProvider}". ` +
    `Use "mercado_pago" ou "asaas".`
  );
}

// Se Mercado Pago está ativo, token é obrigatório
if (paymentProvider === 'mercado_pago' && !process.env.MERCADO_PAGO_ACCESS_TOKEN) {
  throw new Error(
    'PAYMENT_PROVIDER=mercado_pago mas MERCADO_PAGO_ACCESS_TOKEN não foi configurado. ' +
    'Defina a variável no Render Dashboard ou mude PAYMENT_PROVIDER para "asaas".'
  );
}

// Se Asaas está ativo, API key é obrigatória
if (paymentProvider === 'asaas' && !process.env.ASAAS_API_KEY) {
  throw new Error(
    'PAYMENT_PROVIDER=asaas mas ASAAS_API_KEY não foi configurado. ' +
    'Defina a variável no Render Dashboard.'
  );
}

// ============================================
// EXPORT DE CONFIGURAÇÃO
// ============================================

export const env = {
  port: Number(process.env.PORT || 3333),
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL,
  frontendUrl: process.env.FRONTEND_URL,
  vapidSubject: process.env.VAPID_SUBJECT,
  vapidPublicKey: process.env.VAPID_PUBLIC_KEY,
  vapidPrivateKey: process.env.VAPID_PRIVATE_KEY,

  // ============ PAYMENT PROVIDER ============
  paymentProvider: paymentProvider,

  // Credenciais específicas de cada provider
  mercadoPagoAccessToken: process.env.MERCADO_PAGO_ACCESS_TOKEN || null,
  mpWebhookSecret: process.env.MP_WEBHOOK_SECRET || null, // Nossa chave de segurança
  asaasApiKey: process.env.ASAAS_API_KEY || null,

  // ============ INTEGRAÇÕES EXTERNAS ============
  whatsappToken: process.env.WHATSAPP_TOKEN,
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
  whatsappBusinessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID,
  whatsappVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN,
  whatsappApiVersion: process.env.WHATSAPP_API_VERSION || 'v25.0',

  resendApiKey: process.env.RESEND_API_KEY,
};

// ============================================
// LOGGING DE CONFIGURAÇÃO (SEGURO)
// ============================================

console.log(`
╔══════════════════════════════════════════════════════════╗
║             PAYMENT PROVIDER CONFIGURATION               ║
╠══════════════════════════════════════════════════════════╣
║ Active Provider:    ${paymentProvider.toUpperCase().padEnd(36)} ║
║ Mercado Pago Token: ${(process.env.MERCADO_PAGO_ACCESS_TOKEN ? '✅ Configurado' : '❌ Não cfg').padEnd(36)} ║
║ Webhook Secret MP:  ${(process.env.MP_WEBHOOK_SECRET ? '✅ Blindado' : '⚠️ Vulnerável').padEnd(35)} ║
║ Asaas API Key:      ${(process.env.ASAAS_API_KEY ? '✅ Configurado' : '❌ Não cfg').padEnd(36)} ║
╚══════════════════════════════════════════════════════════╝
`);

export default env;
