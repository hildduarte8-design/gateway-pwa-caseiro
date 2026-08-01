/**
 * ============================================
 * SERVIÇO DE COBRANÇA
 * cobrancaService.js
 * ============================================
 * Consulta dados de cobrança no Asaas
 * Formata dados para disparo via WhatsApp
 */

import { pool } from '../db.js';
import { getPaymentAdapter } from './payment/paymentFactory.js';

/**
 * Obter dados de cobrança atrasada para WhatsApp
 * @param {number} cobrancaId - ID da cobrança no banco local
 * @returns {Object} { cliente, cobranca, pix, boleto, mensagem }
 */
export async function obterDadosCobrancaParaWhatsApp(cobrancaId) {
  try {
    // 1. Buscar cobrança no banco
    const cobrancaResult = await pool.query(
      `SELECT c.id, c.cliente_id, c.valor, c.descricao, c.vencimento, c.status, 
              c.checkout_url, c.pix_copia_cola, 
              cl.nome, cl.telefone
       FROM cobrancas c
       JOIN clientes cl ON c.cliente_id = cl.id
       WHERE c.id = $1`,
      [cobrancaId]
    );

    if (cobrancaResult.rows.length === 0) {
      throw new Error('Cobrança não encontrada');
    }

    const cobranca = cobrancaResult.rows[0];

    // 2. Se ainda não tem Pix no banco, consulta Asaas
    let pixPayload = cobranca.pix_copia_cola;

    if (!pixPayload && cobranca.checkout_url) {
      try {
        // Tenta extrair o payment ID da URL
        // URL formato: https://sandbox.asaas.com/i/PAY_ABC123
        const paymentIdMatch = cobranca.checkout_url.match(/\/i\/([^/]+)$/);
        
        if (paymentIdMatch) {
          const paymentId = paymentIdMatch[1];
          const adapter = getPaymentAdapter();
          const paymentDetails = await adapter.getPaymentDetails(paymentId);
          
          if (paymentDetails.pixPayload) {
            pixPayload = paymentDetails.pixPayload;
            
            // Salva no banco para não consultar de novo
            await pool.query(
              `UPDATE cobrancas SET pix_copia_cola = $1 WHERE id = $2`,
              [pixPayload, cobrancaId]
            );
          }
        }
      } catch (asaasErr) {
        console.warn('[cobrancaService] Aviso ao consultar Asaas:', asaasErr.message);
        // Continua sem Pix — usará apenas o link do boleto
      }
    }

    // 3. Formatar dados para WhatsApp
    const dataVencimento = new Date(cobranca.vencimento).toLocaleDateString('pt-BR');
    const valorFormatado = `R$ ${parseFloat(cobranca.valor).toFixed(2).replace('.', ',')}`;

    const mensagem = formatarMensagemCobranca({
      nome: cobranca.nome,
      valor: valorFormatado,
      vencimento: dataVencimento,
      descricao: cobranca.descricao,
      pixPayload: pixPayload,
      boleto: cobranca.checkout_url,
    });

    return {
      cliente: {
        id: cobranca.cliente_id,
        nome: cobranca.nome,
        telefone: cobranca.telefone,
      },
      cobranca: {
        id: cobranca.id,
        valor: cobranca.valor,
        descricao: cobranca.descricao,
        vencimento: cobranca.vencimento,
        status: cobranca.status,
      },
      pix: pixPayload || null,
      boleto: cobranca.checkout_url || null,
      mensagem: mensagem,
    };

  } catch (err) {
    console.error('[cobrancaService.obterDadosCobrancaParaWhatsApp] Erro:', err);
    throw err;
  }
}

/**
 * Formatar mensagem de cobrança para WhatsApp
 */
function formatarMensagemCobranca({ nome, valor, vencimento, descricao, pixPayload, boleto }) {
  let mensagem = `Olá ${nome}! 👋\n\n`;
  mensagem += `Notamos que a sua mensalidade está em atraso.\n\n`;
  mensagem += `📋 *Detalhes da Cobrança:*\n`;
  mensagem += `• Descrição: ${descricao}\n`;
  mensagem += `• Valor: ${valor}\n`;
  mensagem += `• Vencimento: ${vencimento}\n\n`;

  if (pixPayload) {
    mensagem += `⚡ *Pix Copia e Cola (Copie e cole no seu banco):*\n`;
    mensagem += `${pixPayload}\n\n`;
  }

  if (boleto) {
    mensagem += `📄 *Ou pague via Boleto/Cartão:*\n`;
    mensagem += `${boleto}\n\n`;
  }

  mensagem += `⚠️ *Atenção:* Para evitar bloqueio do sinal do seu veículo, efetue o pagamento o quanto antes!\n\n`;
  mensagem += `Qualquer dúvida, estamos à disposição! 💬`;

  return mensagem;
}

/**
 * Listar todos os clientes com cobranças atrasadas
 */
export async function listarClientesAtrasados() {
  try {
    const result = await pool.query(
      `SELECT 
        cl.id as cliente_id,
        cl.nome,
        cl.telefone,
        COUNT(c.id) as quantidade_atrasadas,
        SUM(c.valor) as total_atrasado,
        MIN(c.vencimento) as primeira_vencimento
       FROM clientes cl
       JOIN cobrancas c ON cl.id = c.cliente_id
       WHERE c.status = 'ATRASADA' AND cl.deletado_em IS NULL
       GROUP BY cl.id, cl.nome, cl.telefone
       ORDER BY cl.nome`,
    );

    return result.rows;

  } catch (err) {
    console.error('[cobrancaService.listarClientesAtrasados] Erro:', err);
    throw err;
  }
}

/**
 * Obter todas as cobranças atrasadas de um cliente
 */
export async function obterCobrancasAtrasadasDoCliente(clienteId) {
  try {
    const result = await pool.query(
      `SELECT id, valor, descricao, vencimento, status
       FROM cobrancas
       WHERE cliente_id = $1 AND status = 'ATRASADA'
       ORDER BY vencimento ASC`,
      [clienteId]
    );

    return result.rows;

  } catch (err) {
    console.error('[cobrancaService.obterCobrancasAtrasadasDoCliente] Erro:', err);
    throw err;
  }
}
