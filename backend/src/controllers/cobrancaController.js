import { pool } from '../db.js';

/**
 * Controller para obter dados de uma cobrança e preparar para disparo via WhatsApp
 * GET /api/admin/cobranca/:cobrancaId/whatsapp
 */
export async function obterDadosWhatsAppCobranca(req, res) {
  try {
    const { cobrancaId } = req.params;

    if (!cobrancaId || !/^\d+$/.test(cobrancaId)) {
      return res.status(400).json({ message: 'ID de cobrança inválido.' });
    }

    // 👉 Buscar dados da cobrança + cliente
    const { rows } = await pool.query(
      `SELECT 
        c.id,
        c.cliente_id as "clienteId",
        c.descricao,
        c.valor,
        c.vencimento,
        c.status,
        c.checkout_url as "checkoutUrl",
        cl.nome as "nomeCliente",
        cl.telefone,
        cl.email
       FROM cobrancas c
       JOIN clientes cl ON c.cliente_id = cl.id
       WHERE c.id = $1`,
      [cobrancaId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Cobrança não encontrada.' });
    }

    const cobranca = rows[0];

    // 👉 Validar permissão: apenas gestor (já validado no middleware exigirGestor)
    // Montar mensagem de WhatsApp
    const dataVencimento = new Date(cobranca.vencimento).toLocaleDateString('pt-BR');
    const statusTexto = cobranca.status === 'PAGA' ? '✅ PAGA' : 
                        cobranca.status === 'PENDENTE' ? '⏳ PENDENTE' :
                        cobranca.status === 'ATRASADA' ? '⚠️ ATRASADA' :
                        '❓ ' + cobranca.status;

    const mensagemWhatsApp = `
Olá ${cobranca.nomeCliente}! 👋

Informações da sua cobrança:

📋 Descrição: ${cobranca.descricao}
💰 Valor: R$ ${cobranca.valor.toFixed(2).replace('.', ',')}
📅 Vencimento: ${dataVencimento}
📊 Status: ${statusTexto}

${cobranca.checkoutUrl ? `💳 Pagar agora: ${cobranca.checkoutUrl}` : ''}

Qualquer dúvida, entre em contato!
`.trim();

    res.json({
      message: 'Dados da cobrança obtidos com sucesso.',
      data: {
        cobrancaId: cobranca.id,
        clienteId: cobranca.clienteId,
        nomeCliente: cobranca.nomeCliente,
        telefone: cobranca.telefone,
        email: cobranca.email,
        valor: cobranca.valor,
        vencimento: dataVencimento,
        status: cobranca.status,
        checkoutUrl: cobranca.checkoutUrl,
        mensagemWhatsApp
      }
    });
  } catch (err) {
    console.error('[cobrancaController] obterDadosWhatsAppCobranca:', err);
    res.status(500).json({ message: 'Erro ao obter dados da cobrança.' });
  }
}