// backend/src/routes/adminRoutes.js
import { expurgarLogsManual } from '../services/cronService.js';
import express from 'express';
import crypto from 'crypto';
import { autenticar, exigirGestor, registrarLog } from '../middlewares/authMiddleware.js';
import { pool } from '../db.js';
import { criarClienteComUsuario, listarClientes, editarCliente, removerCliente, reativarCliente, reativarComNovaData, expurgarCliente } from '../services/authService.js';
import { criarClienteSchema } from '../validations/clienteSchema.js';
import { obterDadosCobrancaParaWhatsApp } from '../services/cobrancaService.js';
// Importação do middleware de rate-limiting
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

   // Total recebido este mês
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

    const tokenAcesso = crypto.randomBytes(32).toString('hex');
    const expiracaoToken = new Date(Date.now() + 24 * 60 * 60 * 1000);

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

// DELETE /api/admin/clientes/:id/purge (LGPD C-02)
router.delete('/clientes/:id/purge', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.id);
    const usuarioId = req.user.id;

    if (isNaN(clienteId)) {
      return res.status(400).json({ success: false, error: 'ID do cliente inválido' });
    }

    const resultado = await expurgarCliente(clienteId, usuarioId);

    if (!resultado.success) {
      console.warn(`⚠️ Falha ao expurgar cliente ${clienteId}: ${resultado.error}`);
      return res.status(resultado.status || 400).json({ success: false, error: resultado.error });
    }

    await registrarLog(
      req.user.id,
      `Expurgou PERMANENTEMENTE cliente ID ${clienteId} (${resultado.cliente.nomeOriginal}) - LGPD C-02`,
      'EXPURGO_PERMANENTE_CLIENTE',
      clienteId
    );

    console.log(`✅ Cliente ${clienteId} expurgado com sucesso`);
    return res.status(200).json({ success: true, message: resultado.message, cliente: resultado.cliente });

  } catch (erro) {
    console.error(`❌ Erro ao expurgar cliente ${req.params.id}:`, erro);
    return res.status(500).json({ success: false, error: erro.message || 'Erro ao expurgar cliente' });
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

    const { rows: usuarioRows } = await pool.query(
      `SELECT id, email FROM usuarios WHERE cliente_id = $1`,
      [clienteId]
    );

    if (!usuarioRows.length) {
      return res.status(404).json({ message: 'Usuário não encontrado para este cliente.' });
    }

    const usuarioId = usuarioRows[0].id;
    const usuarioEmail = usuarioRows[0].email;

    await pool.query(`DELETE FROM invite_tokens WHERE usuario_id = $1`, [usuarioId]);

    const novoToken = crypto.randomBytes(32).toString('hex');
    const expiracaoToken = new Date(Date.now() + 24 * 60 * 60 * 1000);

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

router.post('/notificar/:clienteId', async (req, res) => {
  try {
    const clienteId = parseInt(req.params.clienteId);

    const { rows } = await pool.query(
      `SELECT c.nome, c.telefone, c.servico_contratado, c.dia_vencimento FROM clientes c WHERE c.id = $1`,
      [clienteId]
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'Cliente não encontrado.' });
    }

    const cliente = rows[0];

    console.log(`[NOTIFICAÇÃO] Enviando alerta para ${cliente.nome} - ${cliente.telefone}`);

    await registrarLog(req.user.userId, `Enviou alerta manual para cliente ID ${clienteId}`, 'notificacao_enviada', clienteId);

    res.json({ message: `Notificação enviada para ${cliente.nome}.` });
  } catch (err) {
    console.error('[POST /api/admin/notificar/:clienteId]', err);
    res.status(500).json({ message: 'Erro ao notificar cliente.' });
  }
});

// ============ COBRANÇAS / WHATSAPP ============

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

router.get('/exportar-clientes', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT c.id, c.matricula, c.nome, c.telefone, u.email, c.servico_contratado, c.dia_vencimento, c.valor_mensalidade
       FROM clientes c
       LEFT JOIN usuarios u ON u.cliente_id = c.id
       WHERE c.deletado_em IS NULL
       ORDER BY c.nome ASC`
    );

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

// ============ Histórico de faturas do cliente ============
router.get('/clientes/:id/faturas', async (req, res) => {
  try {
    const { id } = req.params;
    const clienteId = Number(id);

    if (!clienteId || isNaN(clienteId)) {
      return res.status(400).json({ erro: 'ID do cliente inválido' });
    }

    const clienteRow = await pool.query(
      'SELECT id, nome, asaas_customer_id FROM clientes WHERE id = $1 AND deletado_em IS NULL',
      [clienteId]
    );

    if (clienteRow.rows.length === 0) {
      return res.status(404).json({ erro: 'Cliente não encontrado ou inativo' });
    }

    const cliente = clienteRow.rows[0];
    const asaasCustomerId = cliente.asaas_customer_id;

    const cobrancasRow = await pool.query(
      `SELECT id, cliente_id, valor, status, data_emissao, data_pagamento, descricao, asaas_billing_id
       FROM cobrancas WHERE cliente_id = $1 ORDER BY data_emissao DESC LIMIT 50`,
      [clienteId]
    );

    const cobrancas = cobrancasRow.rows || [];

    let cobrancasAsaas = [];
    if (asaasCustomerId && process.env.ASAAS_API_KEY) {
      try {
        const resAsaas = await fetch(
          `https://api-sandbox.asaas.com/v3/payments?customer=${asaasCustomerId}&limit=50`,
          {
            headers: { 'access_token': process.env.ASAAS_API_KEY }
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

// ============ Registrar visualização de CPF ============
router.post('/clientes/:id/registrar-visualizacao-cpf', async (req, res) => {
  try {
    const { id } = req.params;
    const clienteId = Number(id);

    if (!clienteId || isNaN(clienteId)) {
      return res.status(400).json({ erro: 'ID do cliente inválido' });
    }

    const clienteRow = await pool.query('SELECT id, nome FROM clientes WHERE id = $1', [clienteId]);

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

// ============ GESTÃO DE USUÁRIOS ============
// 1. ROTA PARA LISTAR USUÁRIOS
app.get('/api/admin/usuarios', autenticar, verificarAdmin, async (req, res) => {
  try {
    // Substitua 'db.usuarios' pela forma como você acessa seu banco
    const usuarios = await db.usuarios.findMany({
        select: { id: true, nome: true, email: true, role: true }
    });
    
    return res.json({ success: true, data: usuarios });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Erro ao buscar lista de usuários' });
  }
});

// 2. ROTA PARA ALTERAR O CARGO (ROLE)
app.put('/api/admin/usuarios/:id/role', autenticar, verificarAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Validação de segurança básica
    const rolesPermitidos = ['admin', 'gestor', 'suporte', 'financeiro'];
    if (!rolesPermitidos.includes(role)) {
        return res.status(400).json({ message: 'Cargo inválido!' });
    }

    // Atualiza no banco
    await db.usuarios.update({
        where: { id: Number(id) },
        data: { role: role }
    });

    // Opcional: Registrar isso na Auditoria (ótima prática!)
    await registrarAuditoria(req.user.id, `Alterou cargo do usuário ${id} para ${role}`);

    return res.json({ success: true, message: 'Cargo atualizado com sucesso!' });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Erro ao atualizar cargo no banco' });
  }
});

// ============ BAIXA MANUAL DE COBRANÇA (GESTOR) ============
router.post('/cobrancas/baixa-manual', async (req, res) => {
  try {
    const { paymentId, valor, dataPagamento } = req.body;

    if (!paymentId) {
      return res.status(400).json({ success: false, message: 'ID do pagamento não informado.' });
    }

    const asaas = new AsaasAdapter(process.env.ASAAS_API_KEY);

    await asaas.receberPagamentoManual(paymentId, valor, dataPagamento);

    await pool.query(
      `UPDATE cobrancas SET status = 'PAGA' WHERE asaas_payment_id = $1 OR id::text = $2`,
      [String(paymentId), String(paymentId)]
    );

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

export default router;
