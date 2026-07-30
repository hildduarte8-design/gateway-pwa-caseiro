// controllers/pagamentoController.js
import { pool } from '../db.js';
import { AsaasAdapter } from '../adapters/AsaasAdapter.js'; // Ajuste o caminho se necessário

// Inicializa o adapter (Certifique-se de que a variável de ambiente está sendo lida)
const asaas = new AsaasAdapter(process.env.ASAAS_API_KEY);

export async function baixaManualCobranca(req, res) {
  const { paymentId, valor, dataPagamento } = req.body;
  const usuario = req.user; // Presumindo que você tem um middleware de autenticação (JWT)

  // 1. Trava de Hierarquia (Segurança)
  // Substitua 'GESTOR' pela role ou nível de acesso que você usa no seu sistema
  if (usuario.role !== 'GESTOR' && usuario.role !== 'ADMIN') {
    return res.status(403).json({ 
      success: false, 
      message: "Acesso negado. Apenas gestores podem realizar baixas manuais." 
    });
  }

  try {
    // 2. Chama a API do Asaas
    await asaas.receberPagamentoManual(paymentId, valor, dataPagamento);

    // 3. Atualiza o banco de dados local para constar como 'PAGA'
    await pool.query(
      `UPDATE cobrancas SET status = 'PAGA' WHERE asaas_payment_id = $1`,
      [paymentId]
    );

    // 4. Salva no Log de Auditoria (Para aparecer na sua TabAuditoria)
    const detalhesLog = 'LIQUIDACAO_MANUAL';
    const acaoLog = `Cobrança ${paymentId} baixada manualmente no valor de R$ ${valor} por fora do sistema.`;
    
    await pool.query(
      `INSERT INTO logs (acao, detalhes, usuario_id, criado_em) 
       VALUES ($1, $2, $3, NOW())`,
      [acaoLog, detalhesLog, usuario.id]
    );

    return res.status(200).json({ 
      success: true, 
      message: "Baixa manual processada com sucesso!" 
    });

  } catch (error) {
    console.error('Erro no controller de baixa manual:', error);
    return res.status(500).json({ 
      success: false, 
      message: error.message || "Erro interno ao processar a baixa manual." 
    });
  }
}
