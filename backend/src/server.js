import clienteRoutes from './routes/clienteRoutes.js';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Carrega .env da raiz (2 níveis acima)
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import express from 'express';
import cors from 'cors';
import 'dotenv/config';
import helmet from 'helmet';
import { Resend } from 'resend';

import { env } from './config/env.js';
import { pool } from './db.js';

// ============ IMPORTS DE ROTAS (REFATORAÇÃO CONCLUÍDA) ============
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import cobrancasRoutes from './routes/cobrancasRoutes.js';
import pushRoutes from './routes/pushRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import servicosRoutes from './routes/servicosRoutes.js';

// ============ IMPORTS DE SERVIÇOS (mantém apenas o essencial) ============
import { iniciarCronCobrancas, iniciarCronExpurgoLogs } from './services/cronService.js';

// ============ CONFIGURAÇÃO DA APLICAÇÃO ============
const app = express();
const PORT = env.port || process.env.PORT || 3333;
const FRONTEND_URL = env.frontendUrl || process.env.FRONTEND_URL || 'http://localhost:5173';

// 👑 WHITE-LABEL: Configuração dinâmica de nome e remetente
const NOMINAL_APP_NAME = process.env.APP_NAME || 'Gateway Imperial';
const SENDER_EMAIL_DISPLAY = `${NOMINAL_APP_NAME} <onboarding@resend.dev>`;

// Resend está aqui apenas se precisar usar globalmente (ex: jobs de email)
const resend = new Resend(process.env.RESEND_API_KEY);

app.use(adminRoutes);

// ============ MIDDLEWARES GLOBAIS ============
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin: [
      'https://gateway-pwa-caseiro.vercel.app',
      'http://localhost:3000',
      'http://localhost:5173',
    ],
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============ ROTAS (REFATORADAS EM ARQUIVOS SEPARADOS) ============

// Health & Boas-vindas
app.use('/', healthRoutes);

// Autenticação (público + protegido)
app.use('/api/auth', authRoutes);

// Administração (protegido com gestor)
app.use('/api/admin', adminRoutes);

// Cobranças & Webhooks (mix de público e protegido)
app.use('/api/cobrancas', cobrancasRoutes); 
app.use('/api/servicos', servicosRoutes);

// Push & Notificações
app.use('/api', pushRoutes);

//============ PORTABILIDADE DE DADOS ============
app.use('/api/cliente', clienteRoutes);

// ============ CRON JOBS ============
iniciarCronCobrancas();
iniciarCronExpurgoLogs();

// ============ 404 HANDLER ============
app.use((req, res) => {
  res.status(404).json({ message: `Rota não encontrada: ${req.method} ${req.path}` });
});

//============ PORTABILIDADE DE DADOS ============
app.use('/api/cliente', clienteRoutes);

// ============ MIDDLEWARE GLOBAL DE TRATAMENTO DE ERROS ============
app.use((err, req, res, next) => {
  console.error('[GLOBAL ERROR HANDLER]', {
    name: err.name,
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
  });

  if (res.headersSent) {
    return next(err);
  }

  if (err.statusCode && err.statusCode >= 400 && err.statusCode < 500) {
    return res.status(err.statusCode).json({ message: err.message || 'Erro na requisição.' });
  }

  res.status(500).json({ message: 'Erro interno no servidor.' });
});

// ============ INICIAR SERVIDOR ============
app.listen(PORT, () => {
  console.log(`🚀 Backend ${NOMINAL_APP_NAME} rodando na porta ${PORT}`);
  console.log(`📌 CORS: ${FRONTEND_URL}`);
  console.log(`✅ Rotas modulares carregadas com sucesso`);
});

export default app;
