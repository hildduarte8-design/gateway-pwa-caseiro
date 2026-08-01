import { buscarDadosCobrancaWhatsApp } from '../services/cobrancaService.js';

/**
 * ============================================
 * COBRANÇA CONTROLLER
 * Responsável apenas por traduzir requisições Express
 * em chamadas ao cobrancaService — sem regra de negócio aqui.
 * ============================================
 */

// Mapeia códigos de erro de negócio para status HTTP
const STATUS_POR_CODIGO = {
  ID_INVALIDO: 400,
  TELEFONE_AUSENTE: 400,
  COBRANCA_NAO_ENCONTRADA: 404,
};

/**
 * GET/POST — Obter dados de uma cobrança pra disparo via WhatsApp
 * Espera o ID do cliente em req.params.cobrancaId ou req.params.clienteId
 */
export async function obterDadosWhatsAppCobranca(req, res) {
  try {
    const clienteIdInput = req.params.cobrancaId || req.params.clienteId;

    const dados = await buscarDadosCobrancaWhatsApp(clienteIdInput);

    return res.json({
      success: true,
      message: 'Dados de cobrança preparados com sucesso.',
      data: dados,
    });
  } catch (err) {
    console.error('[cobrancaController] obterDadosWhatsAppCobranca:', err);

    const status = STATUS_POR_CODIGO[err.code] || 500;

    return res.status(status).json({
      success: false,
      message: err.message || 'Erro ao obter dados da cobrança.',
    });
  }
}
