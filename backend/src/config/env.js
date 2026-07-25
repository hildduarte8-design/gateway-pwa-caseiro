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

// Calcula o path correto pra raiz
const envPath = path.resolve(__dirname, '../../../.env');

console.log(`
╔════════════════════════════════════════════════╗
║          DEBUG - PROCURANDO .ENV               ║
╠════════════════════════════════════════════════╣
║ __dirname:           ${__dirname}
║ envPath:             ${envPath}
║ Arquivo existe:      ${fs.existsSync(envPath) ? '✅ SIM' : '❌ NÃO'}
╚════════════════════════════════════════════════╝
`);

// Se não existe, tenta da raiz do projeto
if (!fs.existsSync(envPath)) {
  console.warn('⚠️  .env não encontrado em:', envPath);
  console.warn('Tentando alternativa...');
  
  // Tenta procurar o .env em outros lugares
  const alternativas = [
    path.resolve(__dirname, '../../../../.env'),  // 4 níveis (caso structure seja diferente)
    path.resolve(__dirname, '../../.env'),         // 2 níveis
    path.resolve(process.cwd(), '.env'),           // Diretório de execução atual
  ];
  
  for (const alt of alternativas) {
    if (fs.existsSync(alt)) {
      console.log('✅ Encontrado em:', alt);
      dotenv.config({ path: alt });
      break;
    }
  }
} else {
  dotenv.config({ path: envPath });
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