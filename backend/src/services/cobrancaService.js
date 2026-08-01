import { pool } from '../db.js';

/**
 * ============================================
 * COBRANÇA SERVICE
 * Regra de negócio pura para preparar dados de cobrança
 * para disparo via WhatsApp — sem nenhuma dependência de Express.
 * ============================================
 *
 * Esta função não conhece req/res. Ela recebe um clienteId,
 * busca a cobrança pendente/atrasada mais próxima do vencimento,
 * monta a mensagem e o link do WhatsApp, e retorna os dados prontos.
 *
 * Em caso de problema (ID inválido, sem cobrança, sem telefone),
 * lança um erro com `code` definido, para o controller traduzir
 * no status HTTP correto.
 */
export async function buscarDadosCobrancaWhatsApp(clienteIdInput) {
  const cobrancaId = String(clienteIdInput || '').trim();

  if (!cobrancaId || !/^\d+$/.test(cobrancaId)) {
    const erro = new Error('ID inválido.');
    erro.code = 'ID_INVALIDO';
    throw erro;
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
    const erro = new Error('Nenhuma cobrança pendente/atrasada encontrada para este cliente.');
    erro.code = 'COBRANCA_NAO_ENCONTRADA';
    throw erro;
  }

  const cobranca = rows[0];

  // 👉 Validar telefone
  if (!cobranca.telefone) {
    const erro = new Error('Cliente não possui telefone cadastrado.');
    erro.code = 'TELEFONE_AUSENTE';
    throw erro;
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

  return {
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
    linkWhatsApp,
  };
}
