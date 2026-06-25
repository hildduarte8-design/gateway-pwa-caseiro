import { MercadoPagoConfig, Preference } from 'mercadopago';
import { env } from '../config/env.js';

// 1. Inicia o Mercado Pago usando o token de acesso (que ficará no cofre do Render)
export const mpClient = new MercadoPagoConfig({ 
  accessToken: env.mercadoPagoAccessToken 
});

// 2. Prepara a ferramenta "Preference" (que é o que gera o link de pagamento do Checkout Pro)
export const mpPreference = new Preference(mpClient);
