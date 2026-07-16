import { pool } from '../db.js';

/**
 * Controller para obter dados de uma cobrança e preparar para disparo via WhatsApp
 * GET /api/admin/cobranca/:clienteId/whatsapp
 * 
 * Busca a PRIMEIRA cobrança VENCIDA ou ATRASADA do cliente
 * e gera o link formatado para WhatsApp
 */
export async function obterDadosWhatsAppCobranca(req, res) {
  try {
    const { cobrancaId } = req.params; // Aqui é clienteId mas mantemos o param name por compatibilidade com route

    if (!cobrancaId || !/^\d+$/.test(cobrancaId)) {
      return res.status(400).json({ success: false, message: 'ID inválido.' });
    }

    // 👉 Buscar a PRIMEIRA cobrança vencida/atrasada deste cliente
    const { rows } = await pool.query(
      `SELECT 
        c.id as "cobrancaId",
        c.cliente_id as "clienteId",
        c.descricao,
        c.valor,
        c.vencimento,
        c.status,
        cl.nome as "nomeCliente",
        cl.telefone
       FROM cobrancas c
       JOIN clientes cl ON c.cliente_id = cl.id
       WHERE cl.id = $1 
         AND c.status IN ('PENDENTE', 'ATRASADA')
       ORDER BY c.vencimento ASC
       LIMIT 1`,
      [cobrancaId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Nenhuma cobrança pendente/atrasada encontrada para este cliente.' 
      });
    }

    const cobranca = rows[0];

    // 👉 Validar telefone
    if (!cobranca.telefone) {
      return res.status(400).json({ 
        success: false, 
        message: 'Cliente não possui telefone cadastrado.' 
      });
    }

    // 👉 Converter valor para Number (pode vir como string do Postgres)
    const valor = Number(cobranca.valor);

    // 👉 Formatar data
    const dataVencimento = new Date(cobranca.vencimento).toLocaleDateString('pt-BR');
    
    // 👉 Montar mensagem de WhatsApp
    const statusTexto = cobranca.status === 'PAGA' ? '✅ PAGA' : 
                        cobranca.status === 'PENDENTE' ? '⏳ PENDENTE' :
                        cobranca.status === 'ATRASADA' ? '⚠️ ATRASADA' :
                        '❓ ' + cobranca.status;

    const mensagem = `Olá ${cobranca.nomeCliente}!

INFORMAÇÕES DA COBRANÇA:

Descrição: ${cobranca.descricao}
Valor: R$ ${valor.toFixed(2).replace('.', ',')}
Vencimento: ${dataVencimento}
Status: ${statusTexto.replace('✅ ', '').replace('⏳ ', '').replace('⚠️ ', '').replace('❓ ', '')}

Por favor, efetue o pagamento assim que possível.

Qualquer dúvida, entre em contato!`;

    // 👉 Gerar link WhatsApp (encode do message)
    const numeroWhatsApp = cobranca.telefone.replace(/\D/g, ''); // Remove tudo que não é número
    const mensagemCodificada = encodeURIComponent(mensagem);
    const linkWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${mensagemCodificada}`;

    res.json({
      success: true,
      message: 'Dados de cobrança preparados com sucesso.',
      data: {
        cobrancaId: cobranca.cobrancaId,
        clienteId: cobranca.clienteId,
        nomeCliente: cobranca.nomeCliente,
        telefone: cobranca.telefone,
        valor: valor,
        vencimento: dataVencimento,
        status: cobranca.status,
        descricao: cobranca.descricao,
        mensagem,
        linkWhatsApp
      }
    });
  } catch (err) {
    console.error('[cobrancaController] obterDadosWhatsAppCobranca:', err);
    res.status(500).json({ 
      success: false, 
      message: 'Erro ao obter dados da cobrança.',
      erro: err.message 
    });
  }
}