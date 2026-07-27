import rateLimit from 'express-rate-limit';

// Limiter estrito para rotas de autenticação (Login, envio de tokens, etc.)
// Regra: Máximo de 10 tentativas a cada 15 minutos por IP
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos em milissegundos
  max: 10, // Limite de requisições por IP
  message: {
    erro: 'Muitas tentativas de acesso a partir deste IP. Por favor, tente novamente após 15 minutos.'
  },
  standardHeaders: true, // Retorna os headers de rate limit no padrão `RateLimit-*`
  legacyHeaders: false, // Desabilita os headers antigos `X-RateLimit-*`
});

// Limiter geral para o resto da API administrativa (proteção extra)
// Regra: Máximo de 100 requisições a cada 15 minutos por IP
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, 
  message: {
    erro: 'Muitas requisições feitas por este IP. Por favor, aguarde alguns minutos antes de tentar novamente.'
  },
  standardHeaders: true,
  legacyHeaders: false,
});
