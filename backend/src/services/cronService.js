import cron from 'node-cron';
import { pool } from '../db.js';
import { sendWhatsAppMessage, connectWhatsApp, disconnectWhatsApp } from './whatsappSession.js';

/**
 * Busca cobranças que vencem TODAY
 */
async function buscarCobrancasVencendoHoje() {
  try {
    const hoje = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    const query = `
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
    `;

    const { rows } = await pool.query(query, [hoje]);
    return rows;
  } catch (error) {
    console.error('❌ Erro ao buscar cobranças:', error.message);
    return [];
  }
}

/**
 * Formata a mensagem de cobrança
 */
function formatarMensagemCobranca(cobranca) {
  const dataVencimento = new Date(cobranca.vencimento).toLocaleDateString('pt-BR');
  const valor = parseFloat(cobranca.valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

  return `Olá ${cobranca.nome}! 👋

Passando para lembrar que você tem uma cobrança pendente:

📄 ${cobranca.descricao}
💰 Valor: ${valor}
📅 Vencimento: ${dataVencimento}

Por favor, regularize sua situação para evitar juros e multa.

Imperial Gateway 🏛️`;
}

/**
 * Executa o envio de mensagens com delay
 */
async function enviarCobrancas(cobrancas) {
  if (cobrancas.length === 0) {
    console.log('ℹ️ Nenhuma cobrança vencendo hoje.');
    return { enviados: 0, falhados: 0, total: 0 };
  }

  console.log(`📤 Iniciando envio de ${cobrancas.length} mensagens...`);

  let enviados = 0;
  let falhados = 0;

  // Conectar ao WhatsApp ANTES de começar
  try {
    await connectWhatsApp();
    console.log('🔗 Conectado ao WhatsApp. Aguarde 5 segundos antes de enviar...');
    await new Promise((resolve) => setTimeout(resolve, 5000));
  } catch (error) {
    console.error('❌ Falha ao conectar ao WhatsApp:', error.message);
    return { enviados: 0, falhados: cobrancas.length, total: cobrancas.length };
  }

  // Loop com delay de 20 segundos
  for (let i = 0; i < cobrancas.length; i++) {
    const cobranca = cobrancas[i];

    // Validação básica
    if (!cobranca.telefone || cobranca.telefone.trim() === '') {
      console.warn(`⚠️  Cliente ${cobranca.nome} sem telefone. Pulando...`);
      falhados++;
      continue;
    }

    const mensagem = formatarMensagemCobranca(cobranca);

    try {
      const sucesso = await sendWhatsAppMessage(cobranca.telefone, mensagem);
      if (sucesso) {
        enviados++;
        console.log(`✅ [${i + 1}/${cobrancas.length}] ${cobranca.nome}`);
      } else {
        falhados++;
      }
    } catch (error) {
      console.error(`❌ [${i + 1}/${cobrancas.length}] Erro para ${cobranca.nome}:`, error.message);
      falhados++;
    }

    // Delay de 20 segundos (exceto na última mensagem)
    if (i < cobrancas.length - 1) {
      console.log(`⏳ Aguardando 20s antes da próxima...`);
      await new Promise((resolve) => setTimeout(resolve, 20000));
    }
  }

  // Desconectar depois de terminar
  try {
    await disconnectWhatsApp();
    console.log('👋 Desconectado do WhatsApp.');
  } catch (error) {
    console.error('⚠️  Erro ao desconectar:', error.message);
  }

  return { enviados, falhados, total: cobrancas.length };
}

/**
 * Inicia o Cron Job (roda todos os dias às 9:00 AM)
 * Ajuste o schedule conforme necessário:
 * - '0 9 * * *' = 09:00 todos os dias
 * - '*/5 * * * *' = a cada 5 minutos (para teste)
 */
export function iniciarCronCobrancas() {
  console.log('🕐 Agendador de cobranças iniciado. Rodarà às 09:00 diariamente.');

// ALTERNAR AQUI: use o schedule de TESTE ou PRODUÇÃO
  const schedule = '0 9 * * *'; // Produção: 09:00 todos os dias
  // const schedule = '0-59/5 * * * *'; // Teste: a cada 5 minutos

  cron.schedule(schedule, async () => {
    console.log('\n' + '='.repeat(60));
    console.log('⏰ CRON DISPARADO - Iniciando rotina de cobranças');
    console.log('='.repeat(60));

    try {
      const cobrancas = await buscarCobrancasVencendoHoje();
      const resultado = await enviarCobrancas(cobrancas);

      console.log('\n📊 RESUMO:');
      console.log(`   ✅ Enviados: ${resultado.enviados}`);
      console.log(`   ❌ Falhados: ${resultado.falhados}`);
      console.log(`   📈 Total: ${resultado.total}`);
      console.log('='.repeat(60) + '\n');
    } catch (error) {
      console.error('❌ ERRO CRÍTICO no Cron:', error.message);
    }
  });
}

/**
 * Função auxiliar para testar manualmente (chamada via rota HTTP)
 */
export async function testarEnvioManual() {
  console.log('🧪 Iniciando teste manual de envio...');
  const cobrancas = await buscarCobrancasVencendoHoje();
  return await enviarCobrancas(cobrancas);
}
