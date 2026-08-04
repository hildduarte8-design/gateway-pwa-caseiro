// backend/src/routes/adminRoutes.js
import { expurgarLogsManual } from '../services/cronService.js';
import express from 'express';
import crypto from 'crypto';
import { autenticar, exigirGestor, registrarLog } from '../middlewares/authMiddleware.js';
import { pool } from '../db.js';
import { criarClienteComUsuario, listarClientes, editarCliente, removerCliente, reativarCliente, reativarComNovaData, expurgarCliente } from '../services/authService.js';
import { criarClienteSchema } from '../validations/clienteSchema.js';
import { obterDadosCobrancaParaWhatsApp } from '../services/cobrancaService.js';
// Importação do middleware de rate-limiting (Caminho CORRIGIDO: middleware singular, não middlewares)
import { apiLimiter } from '../middlewares/rateLimitMiddleware.js';
import { AsaasAdapter } from '../services/payment/AsaasAdapter.js';

const router = express.Router();

// Middleware: aplicar rate-limit + autenticação + exigir gestor em TODAS as rotas admin
router.use(apiLimiter, autenticar, exigirGestor);

// ============ ANALYTICS ============

router.get('/analytics', async (req, res) => {
  try {
    const mesAtual = new Date().getMonth() + 1;
    const anoAtual = new Date().getFullYear();

    // Total emitido este mês (baseado em quando a cobrança foi criada)
    const emitidoResult = await pool.query(
      `SELECT COALESCE(SUM(valor), 0) as total FROM cobrancas 
       WHERE EXTRACT(MONTH FROM criado_em) = $1 
       AND EXTRACT(YEAR FROM criado_em) = $2`,
      [mesAtual, anoAtual]
    );

   // Total recebido este mês (alterado de 'PAID' para 'PAGA' para bater com o banco)
    const recebidoResult = await pool.query(
      `SELECT COALESCE(SUM(valor), 0) as total FROM cobrancas 
       WHERE status = 'PAGA' 
       AND EXTRACT(MONTH FROM criado_em) = $1 
       AND EXTRACT(YEAR FROM criado_em) = $2`,
      [mesAtual, anoAtual]
    );
    
    const totalEmitido = parseFloat(emitidoResult.rows[0].total);
    const totalRecebido = parseFloat(recebidoResult.rows[0].total);
    const inadimplencia = totalEmitido > 0 ? ((totalEmitido - totalRecebido) / totalEmitido) * 100 : 0;

    res.json({
      data: {
        faturamentoEmitido: totalEmitido,
        totalRecebido: totalRecebido,
        taxaInadimplencia: inadimplencia.toFixed(2),
      },
    });
  } catch (err) {
    console.error('[GET /api/admin/analytics]', err);
    res.status(500).json({ message: 'Erro ao buscar analytics.' });
  }
});

// ============ LOGS / AUDITORIA ============

router.get('/logs', async (req, res) => {
  try {
    // Agora fazemos um JOIN com a tabela de usuários para pegar o email verdadeiro
    const { rows } = await pool.query(
      `SELECT l.*, u.email AS "usuarioEmail" 
       FROM logs_auditoria l
       LEFT JOIN usuarios u ON l.usuario_id = u.id
       ORDER BY l.criado_em DESC 
       LIMIT 100`
    );
    res.json({ data: rows });
  } catch (err) {
    console.error('[GET /api/admin/logs]', err);
    res.status(500).json({ message: 'Erro ao buscar logs.' });
  }
});

router.post('/logs/expurgar-agora', async (req, res) => {
  try {
    console.log(`🧹 [EXPURGO MANUAL] Gestor ${req.user?.id} solicitou expurgo de logs`);

    // Chamar função de expurgo (do cronService)
    const resultado = await expurgarLogsManual();

    if (!resultado.success) {
      console.warn(`⚠️ [EXPURGO MANUAL] Erro ao expurgar: ${resultado.erro}`);
      return res.status(500).json({
        success: false,
        erro: resultado.erro,
        mensagem: 'Erro ao expurgar logs',
      });
    }

    // Registrar auditoria do expurgo manual
    try {
      await registrarLog(
        req.user?.id,
        `Executou expurgo manual de logs — ${resultado.deletados} registros deletados (dados com 60+ dias)`,
        'EXPURGO_MANUAL_LOGS',
        null
      );
    } catch (logError) {
      console.warn(`⚠️ Erro ao registrar auditoria do expurgo: ${logError.message}`);
    }

    console.log(`✅ [EXPURGO MANUAL] ${resultado.deletados} logs deletados com sucesso`);
    return res.status(200).json({
      success: true,
      deletados: resultado.deletados,
      mensagem: resultado.mensagem || `Sucesso! ${resultado.deletados} logs antigos removidos.`,
      timestamp: new Date().toISOString(),
    });

  } catch (erro) {
    console.error(`❌ [EXPURGO MANUAL] ERRO:`, erro);
    return res.status(500).json({
      success: false,
      erro: erro.message || 'Erro ao expurgar logs',
    });
  }
});

// ============ CLIENTES ============

// Listar clientes ativos
router.get('/clientes', async (req, res) => {
  try {
    const clientes = await listarClientes();
    res.json({ data: clientes });
  } catch (err) {
    console.error('[GET /api/admin/clientes]', err);
    res.status(500).json({ message: 'Erro ao listar clientes.' });
  }
});

// Listar clientes desativados
router.get('/clientes-desativados', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT c.*, u.email, u.status as "statusCliente"
       FROM clientes c
       LEFT JOIN usuarios u ON c.id = u.cliente_id
       WHERE c.deletado_em IS NOT NULL
       ORDER BY c.deletado_em DESC`
    );
    res.json({ data: rows });
  } catch (err) {
    console.error('[GET /api/admin/clientes-desativados]', err);
    res.status(500).json({ message: 'Erro ao listar clientes desativados.' });
  }
});

// Criar cliente
router.post('/clientes', async (req, res) => {
  try {
    const validacao = criarClienteSchema.safeParse(req.body);
    if (!validacao.success) {
      return res.status(400).json({ message: 'Dados inválidos.', errors: validacao.error.flatten() });
    }

    const { nome, email, telefone, cpfCnpj, servicoContratado, diaVencimento, valorMensalidade } = validacao.data;

    // Gera token de primeiro acesso
    const tokenAcesso = crypto.randomBytes(32).toString('hex');
    const expiracaoToken = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 horas

    // Cria cliente e usuário em transação
    const resultado = await criarClienteComUsuario({
      nome,
      email,
      telefone,
      cpfCnpj,
      servicoContratado,
      diaVencimento,
      valorMensalidade,
      tokenAcesso,
      expiracaoToken,
    });

    // Registra auditoria
    await registrarLog(req.user.userId, `Criou cliente: ${nome}`, 'cliente_criado', resultado.cliente.id);

    res.status(201).json({
      message: 'Cliente criado com sucesso.',
      data: {
        cliente: resultado.cliente,
        tokenAcesso: resultado.tokenAcesso,
        asaas: resultado.asaas || null,
      },
    });
  } catch (err) {
    console.error('[POST /api/admin/clientes]', err);
    res.status(500).json({ message: err.message || 'Erro ao criar cliente.' });
  }
});

// Editar cliente
router.put('/clientes/:id', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id);
    const { nome, telefone, servicoContratado, diaVencimento, valorMensalidade, cpfCnpj } = req.body;

    const resultado = await editarCliente(clienteId, {
      nome,
      telefone,
      servicoContratado,
      diaVencimento,
      valorMensalidade,
      cpfCnpj,
    });

    await registrarLog(req.user.userId, `Editou cliente ID ${clienteId}`, 'cliente_editado', clienteId);

    res.json({ message: 'Cliente atualizado com sucesso.', data: resultado });
  } catch (err) {
    console.error('[PUT /api/admin/clientes/:id]', err);
    res.status(500).json({ message: err.message || 'Erro ao editar cliente.' });
  }
});

// Remover/desativar cliente
router.delete('/clientes/:id', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id);
    const nomeFinal = req.body.nome || 'Cliente desconhecido';

    await removerCliente(clienteId);

    await registrarLog(req.user.userId, `Desativou cliente ID ${clienteId}`, 'cliente_removido', clienteId);

    res.json({ message: `Cliente "${nomeFinal}" desativado.` });
  } catch (err) {
    console.error('[DELETE /api/admin/clientes/:id]', err);
    res.status(500).json({ message: 'Erro ao remover cliente.' });
  }
});

// DELETE /api/admin/clientes/:id/purge
// Expurga PERMANENTEMENTE um cliente (LGPD C-02)
router.delete('/clientes/:id/purge', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id);
    const usuarioId = req.user.id; // Gestor que está fazendo o expurgo

    if (isNaN(clienteId)) {
      return res.status(400).json({
        success: false,
        error: 'ID do cliente inválido'
      });
    }

    // Chama a função refatorada que faz DELETE real
    const resultado = await expurgarCliente(clienteId, usuarioId);

    if (!resultado.success) {
      console.warn(`⚠️ Falha ao expurgar cliente ${clienteId}: ${resultado.error}`);
      return res.status(resultado.status || 400).json({
        success: false,
        error: resultado.error
      });
    }

    // Registra na auditoria
    await registrarLog(
      req.user.id,
      `Expurgou PERMANENTEMENTE cliente ID ${clienteId} (${resultado.cliente.nomeOriginal}) - LGPD C-02`,
      'EXPURGO_PERMANENTE_CLIENTE',
      clienteId
    );

    console.log(`✅ Cliente ${clienteId} expurgado com sucesso`);
    return res.status(200).json({
      success: true,
      message: resultado.message,
      cliente: resultado.cliente
    });

  } catch (erro) {
    console.error(`❌ Erro ao expurgar cliente ${req.params.id}:`, erro);
    return res.status(500).json({
      success: false,
      error: erro.message || 'Erro ao expurgar cliente'
    });
  }
});

// Reativar cliente
router.put('/clientes/:id/reativar', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id);

    const resultado = await reativarCliente(clienteId);

    await registrarLog(req.user.userId, `Reativou cliente ID ${clienteId}`, 'cliente_reativado', clienteId);

    res.json({ message: 'Cliente reativado com sucesso.', data: resultado });
  } catch (err) {
    console.error('[PUT /api/admin/clientes/:id/reativar]', err);
    res.status(500).json({ message: err.message || 'Erro ao reativar cliente.' });
  }
});

// Reativar com novo dia de vencimento
router.put('/clientes/:id/reativar-assinatura', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id);
    const { diaVencimento } = req.body;

    if (!diaVencimento) {
      return res.status(400).json({ message: 'Dia de vencimento é obrigatório.' });
    }

    const resultado = await reativarComNovaData(clienteId, diaVencimento);

    await registrarLog(req.user.userId, `Reativou assinatura do cliente ID ${clienteId}`, 'assinatura_reativada', clienteId);

    res.json({ message: 'Assinatura reativada com sucesso.', data: resultado });
  } catch (err) {
    console.error('[PUT /api/admin/clientes/:id/reativar-assinatura]', err);
    res.status(500).json({ message: err.message || 'Erro ao reativar assinatura.' });
  }
});

// Reenviar token de primeiro acesso
router.post('/clientes/:id/reenviar-acesso', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id);

    // Busca o usuário associado ao cliente (agora também pega o email)
    const { rows: usuarioRows } = await pool.query(
      `SELECT id, email FROM usuarios WHERE cliente_id = $1`,
      [clienteId]
    );

    if (!usuarioRows.length) {
      return res.status(404).json({ message: 'Usuário não encontrado para este cliente.' });
    }

    const usuarioId = usuarioRows[0].id;
    const usuarioEmail = usuarioRows[0].email;

    // Deleta token antigo se existir
    await pool.query(
      `DELETE FROM invite_tokens WHERE usuario_id = $1`,
      [usuarioId]
    );

    // Gera novo token
    const novoToken = crypto.randomBytes(32).toString('hex');
    const expiracaoToken = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h

    await pool.query(
      `INSERT INTO invite_tokens (token, usuario_id, cliente_id, email, expira_em, usado)
       VALUES ($1, $2, $3, $4, $5, false)`,
      [novoToken, usuarioId, clienteId, usuarioEmail, expiracaoToken]
    );

    await registrarLog(req.user.userId, `Reenviou token de acesso para cliente ID ${clienteId}`, 'token_reenviado', clienteId);

    res.json({
      message: 'Token reenviado com sucesso.',
      data: { tokenAcesso: novoToken },
    });
  } catch (err) {
    console.error('[POST /api/admin/clientes/:id/reenviar-acesso]', err);
    res.status(500).json({ message: err.message || 'Erro ao reenviar token.' });
  }
});

// ============ NOTIFICAÇÕES ============

// Notificar cliente manualmente
router.post('/notificar/:clienteId', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.clienteId);

    // Busca dados do cliente pra notificação
    const { rows } = await pool.query(
      `SELECT c.nome, c.telefone, c.servico_contratado, c.dia_vencimento FROM clientes c WHERE c.id = $1`,
      [clienteId]
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'Cliente não encontrado.' });
    }

    const cliente = rows[0];

    // Envia notificação (WhatsApp ou push — implementado em whatsappService, etc)
    // Por agora, apenas log
    console.log(`[NOTIFICAÇÃO] Enviando alerta para ${cliente.nome} - ${cliente.telefone}`);

    await registrarLog(req.user.userId, `Enviou alerta manual para cliente ID ${clienteId}`, 'notificacao_enviada', clienteId);

    res.json({ message: `Notificação enviada para ${cliente.nome}.` });
  } catch (err) {
    console.error('[POST /api/admin/notificar/:clienteId]', err);
    res.status(500).json({ message: 'Erro ao notificar cliente.' });
  }
});

// ============ COBRANÇAS / WHATSAPP ============

// Dados pra disparo manual via WhatsApp
router.get('/cobranca/:cobrancaId/whatsapp', async (req, res) => {
  try {
    const cobrancaId = req.params.cobrancaId;

    const dados = await obterDadosCobrancaParaWhatsApp(cobrancaId);

    res.json({ data: dados });
  } catch (err) {
    console.error('[GET /api/admin/cobranca/:cobrancaId/whatsapp]', err);

    const status = err.message === 'Cobrança não encontrada' ? 404 : 500;
    res.status(status).json({ message: err.message || 'Erro ao obter dados de WhatsApp.' });
  }
});

// ============ EXPORTAÇÃO ============

// Exportar clientes em CSV
router.get('/exportar-clientes', async (req, res) => {
  try {
    // 🔧 BUGFIX:
    // - Trocar c.ativo (coluna não existe) por c.deletado_em IS NULL (soft-delete correto)
    // - Trocar c.email (pertence a usuarios) por u.email após JOIN
    const { rows } = await pool.query(
      `SELECT c.id, c.matricula, c.nome, c.telefone, u.email, c.servico_contratado, c.dia_vencimento, c.valor_mensalidade
       FROM clientes c
       LEFT JOIN usuarios u ON u.cliente_id = c.id
       WHERE c.deletado_em IS NULL
       ORDER BY c.nome ASC`
    );

    // Monta CSV (CPF/CNPJ removido por LGPD)
    const headers = 'ID,Matrícula,Nome,Telefone,Email,Serviço,Dia Vencimento,Valor Mensalidade\n';
    const csvContent = rows
      .map(
        (c) =>
          `${c.id},"${c.matricula}","${c.nome}","${c.telefone}","${c.email || ''}","${c.servico_contratado || ''}",${c.dia_vencimento || ''},${c.valor_mensalidade || 0}`
      )
      .join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="clientes-gateway.csv"');
    res.send(headers + csvContent);

    await registrarLog(req.user.userId, 'Exportou relatório de clientes', 'exportacao_csv', null);
  } catch (err) {
    console.error('[GET /api/admin/exportar-clientes]', err);
    res.status(500).json({ message: 'Erro ao exportar clientes.' });
  }
});

// ============ Buscar histórico de cobranças do cliente ============
router.get('/clientes/:id/faturas', async (req, res) => {
  try {
    const { id } = req.params;
    const clienteId = Number(id);

    if (!clienteId || isNaN(clienteId)) {
      return res.status(400).json({ erro: 'ID do cliente inválido' });
    }

    // Utilizando pool.query
    const clienteRow = await pool.query(
      'SELECT id, nome, asaas_customer_id FROM clientes WHERE id = $1 AND deletado_em IS NULL',
      [clienteId]
    );

    if (clienteRow.rows.length === 0) {
      return res.status(404).json({ erro: 'Cliente não encontrado ou inativo' });
    }

    const cliente = clienteRow.rows[0];
    const asaasCustomerId = cliente.asaas_customer_id;

    // Utilizando pool.query
    const cobrancasRow = await pool.query(
      `SELECT 
        id, 
        cliente_id, 
        valor, 
        status, 
        data_emissao, 
        data_pagamento, 
        descricao,
        asaas_billing_id
      FROM cobrancas 
      WHERE cliente_id = $1 
      ORDER BY data_emissao DESC 
      LIMIT 50`,
      [clienteId]
    );

    const cobrancas = cobrancasRow.rows || [];

    // Se tiver asaasCustomerId, fazer fetch na API do Asaas
    let cobrancasAsaas = [];
    if (asaasCustomerId && process.env.ASAAS_API_KEY) {
      try {
        const resAsaas = await fetch(
          `https://api-sandbox.asaas.com/v3/payments?customer=${asaasCustomerId}&limit=50`,
          {
            headers: {
              'access_token': process.env.ASAAS_API_KEY,
            }
          }
        );

        if (resAsaas.ok) {
          const dataAsaas = await resAsaas.json();
          cobrancasAsaas = (dataAsaas.data || []).map(c => ({
            id: c.id,
            value: c.value,
            status: c.status,
            dueDate: c.dueDate,
            confirmedDate: c.confirmedDate,
            description: c.description || 'Cobrança Asaas',
            billingType: c.billingType,
          }));
        }
      } catch (err) {
        console.error('Erro ao buscar faturas do Asaas:', err);
      }
    }

    const faturas = asaasCustomerId && cobrancasAsaas.length > 0
      ? cobrancasAsaas
      : cobrancas.map(c => ({
          id: c.id,
          value: c.valor,
          status: c.status,
          dueDate: c.data_emissao,
          confirmedDate: c.data_pagamento,
          description: c.descricao || 'Cobrança',
        }));

    await registrarLog(
      req.user.userId, 
      `Visualizou ${faturas.length} faturas do cliente "${cliente.nome}"`,
      'VISUALIZAR_FATURAS_CLIENTE',
      clienteId
    );

    res.json({
      sucesso: true,
      data: faturas,
      total: faturas.length,
      cliente: {
        id: cliente.id,
        nome: cliente.nome,
        asaasCustomerId: asaasCustomerId || null
      }
    });
  } catch (err) {
    console.error('Erro ao buscar faturas:', err);
    res.status(500).json({ erro: 'Erro ao buscar faturas do cliente' });
  }
});

// ============ Registrar quando CPF foi revelado (auditoria sensível) ============
router.post('/clientes/:id/registrar-visualizacao-cpf', async (req, res) => {
  try {
    const { id } = req.params;
    const clienteId = Number(id);

    if (!clienteId || isNaN(clienteId)) {
      return res.status(400).json({ erro: 'ID do cliente inválido' });
    }

    // Utilizando pool.query
    const clienteRow = await pool.query(
      'SELECT id, nome FROM clientes WHERE id = $1',
      [clienteId]
    );

    if (clienteRow.rows.length === 0) {
      return res.status(404).json({ erro: 'Cliente não encontrado' });
    }

    const cliente = clienteRow.rows[0];

    await registrarLog(
      req.user.userId,
      `Revelou CPF/CNPJ completo do cliente "${cliente.nome}" no painel de gestão`,
      'REVELOU_CPF_CLIENTE',
      clienteId
    );

    res.json({
      sucesso: true,
      mensagem: 'Ação registrada em auditoria com sucesso'
    });
  } catch (err) {
    console.error('Erro ao registrar visualização de CPF:', err);
    res.status(500).json({ erro: 'Erro ao registrar em auditoria' });
  }
});

// ============ NOVO: BAIXA MANUAL DE COBRANÇA (GESTOR) ============
router.post('/cobrancas/baixa-manual', async (req, res) => {
  try {
    const { paymentId, valor, dataPagamento } = req.body;

    if (!paymentId) {
      return res.status(400).json({ success: false, message: 'ID do pagamento não informado.' });
    }

    // Inicializa o Adapter do Asaas (ele detecta automaticamente se é Sandbox pela chave)
    const asaas = new AsaasAdapter(process.env.ASAAS_API_KEY);

    // 1. Executa a baixa manual na API do Asaas (Sandbox ou Produção dependendo da chave)
    await asaas.receberPagamentoManual(paymentId, valor, dataPagamento);

    // 2. Atualiza o status no banco local para 'PAGA' (padronizado em português)
    await pool.query(
      `UPDATE cobrancas SET status = 'PAGA' WHERE asaas_payment_id = $1 OR id::text = $2`,
      [String(paymentId), String(paymentId)]
    );

    // 3. Registra na Auditoria (aparecerá na TabAuditoria com a etiqueta LIQUIDACAO_MANUAL)
    const acaoLog = `Cobrança ${paymentId} baixada manualmente no valor de R$ ${valor} (por fora do sistema).`;
    await registrarLog(
      req.user.userId,
      acaoLog,
      'LIQUIDACAO_MANUAL',
      null
    );

    return res.status(200).json({
      success: true,
      message: 'Baixa manual processada e registrada com sucesso.'
    });

  } catch (err) {
    console.error('[POST /api/admin/cobrancas/baixa-manual]', err);
    return res.status(500).json({
      success: false,
      message: err.message || 'Erro ao processar baixa manual.'
    });
  }
});

// ============================================================================
// ✅ ADICIONE ISTO AO SEU AdminPage.tsx
// ============================================================================

// ============================================================================
// 1. ADICIONAR ESTADO (perto dos outros estados)
// ============================================================================

const [expurgoCarregando, setExpurgoCarregando] = useState(false);
const [ultimoExpurgo, setUltimoExpurgo] = useState<string | null>(null);

// ============================================================================
// 2. ADICIONAR FUNÇÃO DE EXPURGO MANUAL
// ============================================================================

const handleExpurgarLogsAgora = async () => {
  if (!window.confirm('Tem certeza? Isso vai deletar TODOS os logs com mais de 60 dias (irreversível).')) {
    return;
  }

  setExpurgoCarregando(true);

  try {
    const response = await fetch('/api/admin/logs/expurgar-agora', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      const erro = await response.json();
      onMensagem?.(erro.erro || 'Erro ao expurgar logs', 'erro');
      return;
    }

    const resultado = await response.json();

    // Mostrar resultado
    onMensagem?.(
      `✅ ${resultado.deletados} logs expurgados com sucesso!`,
      'sucesso'
    );

    // Armazenar timestamp do último expurgo
    setUltimoExpurgo(resultado.timestamp);

    // Recarregar logs (se tiver função buscarLogs)
    buscarLogs?.();

  } catch (erro: any) {
    console.error('Erro ao expurgar logs:', erro);
    onMensagem?.(erro.message || 'Erro ao expurgar logs', 'erro');
  } finally {
    setExpurgoCarregando(false);
  }
};

// ============================================================================
// 3. ADICIONAR BOTÃO NA ABA AUDITORIA (TabAuditoria ou onde renderiza logs)
// ============================================================================

// Procure onde você renderiza a aba de auditoria/logs e adicione:

{state === 'auditoria' && (
  <div className="p-6">
    {/* HEADER COM BOTÃO EXPURGO */}
    <div className="flex justify-between items-center mb-6">
      <h2 className="text-2xl font-bold text-gray-900">📋 Auditoria / Logs</h2>
      
      {/* ✅ BOTÃO EXPURGO MANUAL */}
      <div className="flex gap-3">
        <button
          onClick={handleExpurgarLogsAgora}
          disabled={expurgoCarregando}
          className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition font-medium text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          title="LGPD C-03: Deletar logs com 60+ dias (cron automático roda às 02:00 UTC)"
        >
          {expurgoCarregando ? (
            <>
              <span className="animate-spin">⏳</span>
              Expurgando...
            </>
          ) : (
            <>
              🧹 Limpar Logs Agora
            </>
          )}
        </button>

        {ultimoExpurgo && (
          <span className="text-sm text-gray-600 flex items-center gap-1">
            ✅ Último expurgo: {new Date(ultimoExpurgo).toLocaleString('pt-BR')}
          </span>
        )}
      </div>
    </div>

    {/* INFORMAÇÃO SOBRE O CRON */}
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
      <p className="text-sm text-blue-800">
        <strong>🔔 Cron Automático:</strong> Logs com mais de 60 dias são expurgados automaticamente todos os dias às 02:00 UTC.
        Você também pode clicar no botão acima para fazer uma limpeza manual agora mesmo.
      </p>
    </div>

    {/* LISTA DE LOGS (seu código existente) */}
    {/* ... resto da aba de auditoria ... */}
  </div>
)}

// ============================================================================
// 4. ADICIONAR FUNÇÃO buscarLogs (se não tiver)
// ============================================================================

// Se você já tem uma função que carrega logs, use-a no handleExpurgarLogsAgora:
// buscarLogs?.();

// Se não tem, pode deixar vazio ou criar:
const buscarLogs = async () => {
  // Função que recarrega a lista de logs (se aplicável)
};

router.post('/logs/expurgar-agora', async (req, res) => {
  try {
    console.log(`🧹 [EXPURGO MANUAL] Gestor ${req.user?.id} solicitou expurgo de logs`);
 
    // Chamar função de expurgo (do cronService)
    const resultado = await expurgarLogsManual();
 
    if (!resultado.success) {
      console.warn(`⚠️ [EXPURGO MANUAL] Erro ao expurgar: ${resultado.erro}`);
      return res.status(500).json({
        success: false,
        erro: resultado.erro,
        mensagem: 'Erro ao expurgar logs',
      });
    }
 
    // Registrar auditoria do expurgo manual
    try {
      await registrarLog(
        req.user?.id,
        `Executou expurgo manual de logs — ${resultado.deletados} registros deletados (dados com 60+ dias)`,
        'EXPURGO_MANUAL_LOGS',
        null // sem cliente_id (é ação de sistema)
      );
    } catch (logError) {
      console.warn(`⚠️ Erro ao registrar auditoria do expurgo: ${logError.message}`);
      // Não interrompe a resposta ao usuário
    }
 
    console.log(`✅ [EXPURGO MANUAL] ${resultado.deletados} logs deletados com sucesso`);
    return res.status(200).json({
      success: true,
      deletados: resultado.deletados,
      mensagem: resultado.mensagem,
      dataLimite: resultado.dataLimite,
      timestamp: new Date().toISOString(),
    });
 
  } catch (erro) {
    console.error(`❌ [EXPURGO MANUAL] ERRO:`, erro);
    return res.status(500).json({
      success: false,
      erro: erro.message || 'Erro ao expurgar logs',
    });
  }
});
export default router;
