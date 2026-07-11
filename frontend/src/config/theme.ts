/**
 * Configuração Centralizada de Tema
 * ================================
 * * Este arquivo centraliza TODOS os elementos de identidade visual
 * do sistema. Quando vender para um novo cliente, apenas este
 * arquivo precisa ser alterado.
 * * As variáveis usam import.meta.env.VITE_* do arquivo .env
 * com fallbacks para valores padrão (Gateway Imperial).
 */

export const THEME = {
  // ========== IDENTIDADE DA EMPRESA ==========
  appName: import.meta.env.VITE_APP_NAME || 'Gateway Imperial',
  
  appDescription: import.meta.env.VITE_APP_DESCRIPTION || 
    'Sistema de gestão de clientes e faturamento para pequenos negócios',
  
  companyEmail: import.meta.env.VITE_COMPANY_EMAIL || 'hild.duarte8@gmail.com',
  
  companyPhone: import.meta.env.VITE_COMPANY_PHONE || '(16) 99248-8817',
  
  companyWebsite: import.meta.env.VITE_COMPANY_WEBSITE || 'https://gateway-pwa-caseiro.vercel.app',
  
  // ========== CORES ==========
  colors: {
    primary: import.meta.env.VITE_PRIMARY_COLOR || '#3757E9',      // Azul royal
    secondary: import.meta.env.VITE_SECONDARY_COLOR || '#10b981',   // Verde
    danger: import.meta.env.VITE_DANGER_COLOR || '#ef4444',         // Vermelho
    warning: import.meta.env.VITE_WARNING_COLOR || '#f59e0b',       // Laranja
    success: import.meta.env.VITE_SUCCESS_COLOR || '#10b981',       // Verde
    info: import.meta.env.VITE_INFO_COLOR || '#3b82f6',             // Azul
    gray: import.meta.env.VITE_GRAY_COLOR || '#6b7280',             // Cinza
  },
  
  // ========== TIPOGRAFIA ==========
  fonts: {
    primary: 'Inter, sans-serif',
    secondary: 'Poppins, sans-serif',
  },
  
  // ========== LOGOS E IMAGENS ==========
  assets: {
    logo: import.meta.env.VITE_LOGO_URL || '/logo-gateway-imperial.png',
    logoSmall: import.meta.env.VITE_LOGO_SMALL_URL || '/logo-gateway-imperial-sm.png',
    favicon: import.meta.env.VITE_FAVICON_URL || '/favicon.ico',
  },
  
  // ========== CONFIGURAÇÕES DE NOTIFICAÇÃO ==========
  notifications: {
    senderEmail: import.meta.env.VITE_NOTIFICATION_EMAIL || 'hild.duarte8@gmail.com',
    senderName: import.meta.env.VITE_NOTIFICATION_NAME || 'Gateway Imperial',
  },
  
  // ========== REDES SOCIAIS (opcional) ==========
  social: {
    whatsapp: import.meta.env.VITE_WHATSAPP_NUMBER || '5516992488817',
    instagram: import.meta.env.VITE_INSTAGRAM_URL || null,
    facebook: import.meta.env.VITE_FACEBOOK_URL || null,
  },
  
  // ========== CONFIGURAÇÕES DE EMPRESA ==========
  company: {
    addressLine1: import.meta.env.VITE_ADDRESS_LINE1 || 'Teófilo Otoni, MG',
    addressLine2: import.meta.env.VITE_ADDRESS_LINE2 || 'Brasil',
    cnpj: import.meta.env.VITE_CNPJ || null,
    registrationNumber: import.meta.env.VITE_REGISTRATION_NUMBER || null,
  },
  
  // ========== TERMOS E PRIVACIDADE ==========
  legal: {
    termsUrl: import.meta.env.VITE_TERMS_URL || '/terms',
    privacyUrl: import.meta.env.VITE_PRIVACY_URL || '/privacy',
  },
};

// Funções auxiliares
export const getThemeColor = (colorName: keyof typeof THEME.colors): string => {
  return THEME.colors[colorName];
};

export const getAppName = (): string => {
  return THEME.appName;
};

export const getCompanyEmail = (): string => {
  return THEME.companyEmail;
};

export default THEME;
