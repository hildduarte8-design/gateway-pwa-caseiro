// backend/src/routes/adminRoutes.js
import express from 'express';
import { autenticar, exigirGestor } from '../middlewares/authMiddleware.js';
import { apiLimiter } from '../middlewares/rateLimitMiddleware.js';
import * as adminController from '../controllers/adminController.js';

const router = express.Router();

// Middleware de Segurança Global
router.use(apiLimiter, autenticar, exigirGestor);

// ============ DASHBOARD & ANALYTICS ============
router.get('/analytics', adminController.obterAnalytics);

// ============ LOGS & AUDITORIA ============
router.get('/logs', adminController.obterLogs);
router.post('/logs/expurgar-agora', adminController.expurgarLogs);

// ============ USUÁRIOS ============
router.get('/usuarios', adminController.listarUsuarios);
router.put('/usuarios/:id/role', adminController.atualizarCargoUsuario);

// ============ CLIENTES (CRUD & AÇÕES BÁSICAS) ============
router.get('/clientes', adminController.obterClientes);
router.get('/clientes-desativados', adminController.obterClientesDesativados);
router.post('/clientes', adminController.criarNovoCliente);
router.put('/clientes/:id', adminController.atualizarCliente);
router.delete('/clientes/:id', adminController.desativarCliente);

// ============ CLIENTES (AÇÕES AVANÇADAS) ============
router.delete('/clientes/:id/purge', adminController.expurgarClienteTotal);
router.put('/clientes/:id/reativar', adminController.reativarClienteInativo);
router.put('/clientes/:id/reativar-assinatura', adminController.reativarAssinaturaCliente);
router.post('/clientes/:id/reenviar-acesso', adminController.reenviarAcessoCliente);
router.post('/clientes/:id/registrar-visualizacao-cpf', adminController.registrarVisualizacaoCpf);
router.post('/notificar/:clienteId', adminController.notificarCliente);

// ============ FATURAS, COBRANÇAS & RELATÓRIOS ============
router.get('/exportar-clientes', adminController.exportarClientesCsv);
router.get('/clientes/:id/faturas', adminController.obterFaturasCliente);
router.get('/cobranca/:cobrancaId/whatsapp', adminController.obterDadosWhatsApp);
router.post('/cobrancas/baixa-manual', adminController.baixarCobrancaManual);

export default router;
