/**
 * ============================================
 * CONFIGURAÇÃO DE VARIÁVEIS DE AMBIENTE
 * COM DEBUG PARA RESOLVER O PROBLEMA DO .ENV
 * ============================================
 */

import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Calcula os paths corretos
const envPathBackend = path.resolve(__dirname, '../../.env');      // backend/.env
const envPathRaiz = path.resolve(__dirname, '../../../.env');      // /.env (raiz)

console.log(`
╔════════════════════════════════════════════════╗
║          DEBUG - PROCURANDO .ENV               ║
╠════════════════════════════════════════════════╣
║ __dirname:           ${__dirname}
║ envBackend:          ${envPathBackend}
║ Existe em backend/:  ${fs.existsSync(envPathBackend) ? '✅ SIM' : '❌ NÃO'}
║ envRaiz:             ${envPathRaiz}
║ Existe em /:         ${fs.existsSync(envPathRaiz) ? '✅ SIM' : '❌ NÃO'}
╚════════════════════════════════════════════════╝
`);

// PRIORIDADE: procura em backend/.env primeiro, depois raiz
let envLoaded = false;

if (fs.existsSync(envPathBackend)) {
  console.log('✅ Carregando de backend/.env');
  dotenv.config({ path: envPathBackend });
  envLoaded = true;
} else if (fs.existsSync(envPathRaiz)) {
  console.log('⚠️  .env não encontrado em backend/, usando /.env');
  dotenv.config({ path: envPathRaiz });
  envLoaded = true;
} else {
  console.warn('⚠️  Nenhum arquivo .env encontrado! Usando variáveis de ambiente do sistema.');
}

// Variáveis obrigatórias
const required = [
  'DATABASE_URL',
  'FRONTEND_URL',
];

console.log(`
╔════════════════════════════════════════════════╗
║          VALIDANDO VARIÁVEIS                  ║
╠════════════════════════════════════════════════╣
`);

for (const key of required) {
  const existe = !!process.env[key];
  console.log(`║ ${key.padEnd(30)} ${existe ? '✅ OK' : '❌ FALTANDO'}`);
  
  if (!existe) {
    throw new Error(`Variável obrigatória ausente: ${key}`);
  }
}

console.log(`╚════════════════════════════════════════════════╝
`);

// ============================================
// VALIDAR PAYMENT PROVIDER E CREDENCIAIS
// ============================================

const paymentProvider = (process.env.PAYMENT_PROVIDER || 'asaas').toLowerCase();

if (paymentProvider !== 'mercado_pago' && paymentProvider !== 'asaas') {
  throw new Error(
    `PAYMENT_PROVIDER inválido: "${paymentProvider}". ` +
    `Use "mercado_pago" ou "asaas".`
  );
}

if (paymentProvider === 'mercado_pago' && !process.env.MERCADO_PAGO_ACCESS_TOKEN) {
  throw new Error('PAYMENT_PROVIDER=mercado_pago mas MERCADO_PAGO_ACCESS_TOKEN não foi configurado.');
}

if (paymentProvider === 'asaas' && !process.env.ASAAS_API_KEY) {
  throw new Error('PAYMENT_PROVIDER=asaas mas ASAAS_API_KEY não foi configurado.');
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

  paymentProvider: paymentProvider,

  mercadoPagoAccessToken: process.env.MERCADO_PAGO_ACCESS_TOKEN || null,
  mpWebhookSecret: process.env.MP_WEBHOOK_SECRET || null,
  asaasApiKey: process.env.ASAAS_API_KEY || null,
  asaasWebhookToken: process.env.ASAAS_WEBHOOK_TOKEN || null,

  whatsappToken: process.env.WHATSAPP_TOKEN,
  whatsappPhoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID,
  whatsappBusinessAccountId: process.env.WHATSAPP_BUSINESS_ACCOUNT_ID,
  whatsappVerifyToken: process.env.WHATSAPP_VERIFY_TOKEN,
  whatsappApiVersion: process.env.WHATSAPP_API_VERSION || 'v25.0',

  resendApiKey: process.env.RESEND_API_KEY,
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  appName: process.env.APP_NAME || 'Gateway Imperial',
};

export default env;