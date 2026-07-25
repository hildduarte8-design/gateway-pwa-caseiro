// backend/src/routes/healthRoutes.js
import express from 'express';
import { pool } from '../db.js';

const router = express.Router();

// ============ BOAS-VINDAS ============

// Mensagem inicial do backend
router.get('/', (req, res) => {
  res.json({
    message: '✨ Gateway Imperial — Sistema de Cobrança White-label',
    version: '1.0.0',
    status: 'online',
    api: 'v1',
  });
});

// ============ HEALTH CHECK ============

// Verifica saúde do backend + banco de dados
router.get('/health', async (req, res) => {
  try {
    // Testa conexão com PostgreSQL
    await pool.query('SELECT 1');

    res.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: 'connected',
    });
  } catch (err) {
    console.error('[GET /health]', err);
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      database: 'disconnected',
      error: err.message,
    });
  }
});

export default router;