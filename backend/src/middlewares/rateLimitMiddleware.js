import rateLimit from 'express-rate-limit';

// ============ LIMITER 1: AUTENTICAÇÃO (CRÍTICO) ============
// Proteção contra brute force em login e recuperação de senha
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // Janela de 15 minutos
  max: 10, // Máximo de 10 tentativas por IP
  message: {
    erro: 'Muitas tentativas de acesso a partir deste IP. Por favor, tente novamente após 15 minutos.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      erro: 'Muitas tentativas de acesso. Aguarde 15 minutos.',
      resetTime: new Date(Date.now() + 15 * 60 * 1000).toISOString()
    });
  },
  // Configuração essencial para Vercel/Render identificar o IP real do usuário
  trustProxy: process.env.NODE_ENV === 'production',
  keyGenerator: (req) => {
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() 
      || req.ip 
      || req.connection.remoteAddress 
      || 'unknown';
  }
});

// ============ LIMITER 2: API GERAL (PROTEÇÃO EXTRA) ============
// Proteção geral contra disparos em massa no painel admin
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Limite maior (100 requisições) para uso normal do painel
  message: {
    erro: 'Muitas requisições feitas por este IP. Por favor, aguarde alguns minutos antes de tentar novamente.'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      erro: 'Limite de requisições atingido. Tente novamente em alguns minutos.',
      resetTime: new Date(Date.now() + 15 * 60 * 1000).toISOString()
    });
  },
  trustProxy: process.env.NODE_ENV === 'production',
  keyGenerator: (req) => {
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() 
      || req.ip 
      || req.connection.remoteAddress 
      || 'unknown';
  }
});
