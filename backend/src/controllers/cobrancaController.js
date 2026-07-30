import { pool } from '../db.js';

/**
 * Controller / Serviço para obter dados de uma cobrança e preparar para disparo via WhatsApp
 * Suporta chamada como Middleware Express (req, res) OU chamada direta por ID: obterDadosWhatsAppCobranca(clienteId)
 */
export async function obterDadosWhatsAppCobranca(req, res) {
  // 1. Deteção híbrida de parâmetros (evita quebra se res for undefined)
  const isExpress = res && typeof res.status === 'function';
  
  let clienteIdInput = null;
  if (typeof req === 'object' && req !== null && req.params) {
    clienteIdInput = req.params.cobrancaId || req.params.clienteId;
  } else {
    clienteIdInput = req; // Foi chamado diretamente passando o ID
  }

  try {
    const cobrancaId = String(clienteIdInput || '').trim();

    if (!cobrancaId || !/^\d+$/.test(cobrancaId)) {
      const erroPayload = { success: false, message: 'ID inválido.' };
      if (isExpress) return res.status(400).json(erroPayload);
      throw new Error(erroPayload.message);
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
        c.checkout_url as "checkoutUrl",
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
      const semCobrancaPayload = { 
        success: false, 
        message: 'Nenhuma cobrança pendente/atrasada encontrada para este cliente.' 
      };
      if (isExpress) return res.status(404).json(semCobrancaPayload);
      return semCobrancaPayload;
    }

    const cobranca = rows[0];

    // 👉 Validar telefone
    if (!cobranca.telefone) {
      const semTelPayload = { 
        success: false, 
        message: 'Cliente não possui telefone cadastrado.' 
      };
      if (isExpress) return res.status(400).json(semTelPayload);
      return semTelPayload;
    }

    // 👉 Converter valor para Number
    const valor = Number(cobranca.valor);

    // 👉 Formatar data
    const dataVencimento = new Date(cobranca.vencimento).toLocaleDateString('pt-BR');
    
    // 👉 Montar mensagem de WhatsApp
    const mensagem = `Olá ${cobranca.nomeCliente}! 😊

Espero que esteja tudo bem! 

Vou te enviar os detalhes da sua cobrança:

*Serviço:* ${cobranca.descricao}
*Valor:* R$ ${valor.toFixed(2).replace('.', ',')}
*Vencimento:* ${dataVencimento}

Clique no link abaixo para realizar o pagamento de forma rápida e segura:
${cobranca.checkoutUrl || 'Link de pagamento será enviado em breve'}

Qualquer dúvida ou dificuldade, estamos à disposição para ajudar! 

Obrigado pela confiança! 🙏`;

    // 👉 Gerar link WhatsApp
    const numeroWhatsApp = cobranca.telefone.replace(/\D/g, '');
    const mensagemCodificada = encodeURIComponent(mensagem);
    const linkWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${mensagemCodificada}`;

    const resultadoSucesso = {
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
        checkoutUrl: cobranca.checkoutUrl,
        mensagem,
        linkWhatsApp
      }
    };

    if (isExpress) {
      return res.json(resultadoSucesso);
    }

    return resultadoSucesso;

  } catch (err) {
    console.error('[cobrancaController] obterDadosWhatsAppCobranca:', err);
    
    const erroServer = { 
      success: false, 
      message: 'Erro ao obter dados da cobrança.',
      erro: err.message 
    };

    if (isExpress) {
      return res.status(500).json(erroServer);
    }
    
    throw err;
  }
}
