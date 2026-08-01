import rateLimit from 'express-rate-limit';

/**
 * ============================================================
 * MIDDLEWARES DE RATE-LIMITING (PROTEÇÃO CONTRA BRUTE FORCE)
 * ============================================================
 * 
 * Dois níveis de proteção:
 * 1. authLimiter: Rotas sensíveis (login, token) — 10 req/15min
 * 2. apiLimiter: Resto da API — 100 req/15min
 * 
 * Documentação: https://github.com/nfriedly/express-rate-limit
 */

// ============ LIMITER 1: AUTENTICAÇÃO (CRÍTICO) ============
// Proteção contra brute force em login/password reset/token reenvio
// Regra: Máximo 10 tentativas a cada 15 minutos por IP
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // Janela de 15 minutos em ms
  max: 10, // Limite de requisições por IP
  
  // Customizar mensagem de erro
  message: {
    erro: 'Muitas tentativas de acesso a partir deste IP. Por favor, tente novamente após 15 minutos.'
  },
  
  // Retornar headers padrão RateLimit-* (RFC 6585)
  standardHeaders: true,
  legacyHeaders: false, // Desabilita X-RateLimit-* antigos
  
  // Handler customizado para retornar JSON estruturado
  handler: (req, res) => {
    res.status(429).json({
      erro: 'Muitas tentativas de acesso. Aguarde 15 minutos.',
      resetTime: new Date(Date.now() + 15 * 60 * 1000).toISOString()
    });
  },
  
  // Skip: não aplicar rate limit em certas rotas (opcional)
  skip: (req) => {
    // Não limita health check
    return req.path === '/health';
  },
  
  // Para ambientes com proxy reverso (Vercel, Render, AWS)
  // Usar IP real do cliente, não do proxy
  trustProxy: process.env.NODE_ENV === 'production',
  keyGenerator: (req) => {
    // X-Forwarded-For é setado pelo proxy (Vercel/Render/nginx)
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() 
      || req.ip 
      || req.connection.remoteAddress 
      || 'unknown';
  }
});

// ============ LIMITER 2: API GERAL (PROTEÇÃO EXTRA) ============
// Proteção geral contra DDoS em todo o resto da API
// Regra: Máximo 100 requisições a cada 15 minutos por IP
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 100, // Limite maior — permite uso normal
  
  message: {
    erro: 'Muitas requisições feitas por este IP. Por favor, aguarde alguns minutos antes de tentar novamente.'
  },
  
  standardHeaders: true,
  legacyHeaders: false,
  
  // Handler customizado
  handler: (req, res) => {
    res.status(429).json({
      erro: 'Limite de requisições atingido. Tente novamente em alguns minutos.',
      resetTime: new Date(Date.now() + 15 * 60 * 1000).toISOString()
    });
  },
  
  // Não limita health check
  skip: (req) => {
    return req.path === '/health';
  },
  
  trustProxy: process.env.NODE_ENV === 'production',
  keyGenerator: (req) => {
    return req.headers['x-forwarded-for']?.split(',')[0]?.trim() 
      || req.ip 
      || req.connection.remoteAddress 
      || 'unknown';
  }
});

/**
 * ============================================================
 * COMO USAR ESSES MIDDLEWARES
 * ============================================================
 * 
 * 1. IMPORTAR no seu arquivo de rotas:
 *    import { authLimiter, apiLimiter } from '../middlewares/rateLimitMiddleware.js';
 * 
 * 2. APLICAR em rotas sensíveis (AUTHENTICATION):
 *    router.post('/login', authLimiter, loginHandler);
 *    router.post('/enviar-token', authLimiter, enviarTokenHandler);
 * 
 * 3. APLICAR em rotas administrativas (GERAL):
 *    router.post('/criar-cliente', apiLimiter, criarClienteHandler);
 *    router.put('/editar-cliente', apiLimiter, editarClienteHandler);
 * 
 * ============================================================
 * NOTAS DE PRODUÇÃO
 * ============================================================
 * 
 * - Por padrão, usa MEMORY STORE (tudo em RAM do server)
 * - Para múltiplos servidores, considerar Redis store (futuro)
 * - Proxy reverso? Certifique-se que NODE_ENV=production está setado
 * - Headers de rate limit ajudam clientes a entender limites
 * - Render/Vercel automaticamente ajustam NODE_ENV=production
 * 
 * ============================================================
 */

export default { authLimiter, apiLimiter };
