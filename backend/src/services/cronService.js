import cron from 'node-cron';
import { pool } from '../db.js';
import { sendWhatsAppMessage, connectWhatsApp, disconnectWhatsApp } from './whatsappSession.js';

async function buscarCobrancasVencendoHoje() {
  try {
    const hoje = new Date().toISOString().split('T')[0];

    const { rows } = await pool.query(`
      SELECT 
        cb.id, 
        cb.valor, 
        cb.vencimento, 
        cb.descricao,
        cl.nome, 
        cl.telefone
      FROM cobrancas cb
      JOIN clientes cl ON cb.cliente_id = cl.id
      WHERE DATE(cb.vencimento) = $1 
        AND cb.status = 'PENDENTE'
      ORDER BY cb.id ASC
    `, [hoje]);

    return rows;
  } catch (error) {
    console.error('Erro ao buscar cobranças:', error.message);
    return [];
  }
}

function formatarMensagem(cobranca) {
  const valor = parseFloat(cobranca.valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
  const data = new Date(cobranca.vencimento).toLocaleDateString('pt-BR');

  return `Olá ${cobranca.nome}! 👋\n\nPassando para lembrar que você tem uma cobrança vencendo hoje:\n\n📄 ${cobranca.descricao}\n💰 Valor: ${valor}\n📅 Vencimento: ${data}\n\nRegularize para evitar juros e multa.\n\n🏛️ Imperial Gateway`;
}

async function enviarCobrancas(cobrancas) {
  if (cobrancas.length === 0) {
    console.log('Nenhuma cobrança vencendo hoje.');
    return { enviados: 0, falhados: 0, total: 0 };
  }

  console.log(`Enviando ${cobrancas.length} mensagens...`);

  let enviados = 0;
  let falhados = 0;

  try {
    await connectWhatsApp();
    await new Promise((resolve) => setTimeout(resolve, 5000));
  } catch (error) {
    console.error('Falha ao conectar ao WhatsApp:', error.message);
    return { enviados: 0, falhados: cobrancas.length, total: cobrancas.length };
  }

  for (let i = 0; i < cobrancas.length; i++) {
    const cobranca = cobrancas[i];

    if (!cobranca.telefone || cobranca.telefone.trim() === '') {
      console.warn(`Cliente ${cobranca.nome} sem telefone. Pulando...`);
      falhados++;
      continue;
    }

    const mensagem = formatarMensagem(cobranca);
    const sucesso = await sendWhatsAppMessage(cobranca.telefone, mensagem);

    if (sucesso) {
      enviados++;
      console.log(`[${i + 1}/${cobrancas.length}] Enviado: ${cobranca.nome}`);
    } else {
      falhados++;
    }

    if (i < cobrancas.length - 1) {
      console.log('Aguardando 20s...');
      await new Promise((resolve) => setTimeout(resolve, 20000));
    }
  }

  try {
    await disconnectWhatsApp();
  } catch (error) {
    console.error('Erro ao desconectar:', error.message);
  }

  return { enviados, falhados, total: cobrancas.length };
}

export function iniciarCronCobrancas() {
  console.log('Cron de cobranças iniciado — roda às 09:00 diariamente.');

  cron.schedule('0 9 * * *', async () => {
    console.log('CRON DISPARADO — Rotina de cobranças WhatsApp');

    try {
      const cobrancas = await buscarCobrancasVencendoHoje();
      const resultado = await enviarCobrancas(cobrancas);
      console.log(`Enviados: ${resultado.enviados} | Falhados: ${resultado.falhados} | Total: ${resultado.total}`);
    } catch (error) {
      console.error('ERRO CRÍTICO no Cron:', error.message);
    }
  });
}

export async function testarEnvioManual() {
  console.log('Teste manual de envio iniciado...');
  const cobrancas = await buscarCobrancasVencendoHoje();
  return await enviarCobrancas(cobrancas);
}
