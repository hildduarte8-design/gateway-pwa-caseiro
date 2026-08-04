// backend/src/routes/clienteRoutes.js
import express from 'express';
import { pool } from '../db.js';
import { autenticar, registrarLog } from '../middlewares/authMiddleware.js';

const router = express.Router();

// LGPD C-05: Exportar dados pessoais do próprio cliente logado
router.get('/exportar-dados', autenticar, async (req, res) => {
  try {
    // 🕵️ ESPIÃO: Isso vai imprimir no terminal do Render exatamente o que tem dentro do token
    console.log("🕵️ Payload JWT do usuário logado:", req.user);

    // Garante que o usuário logado possui um cliente_id associado (tenta snake_case e camelCase)
    const clienteId = req.user.cliente_id || req.user.clienteId;

    if (!clienteId) {
      return res.status(403).json({ 
        success: false, 
        message: 'Acesso restrito. Não encontramos o ID do cliente no seu token de acesso.' 
      });
    }

    // 1. Buscar dados cadastrais
    const clienteRes = await pool.query(
      'SELECT id, matricula, nome, telefone, servico_contratado, dia_vencimento, valor_mensalidade, criado_em FROM clientes WHERE id = $1',
      [clienteId]
    );

    if (clienteRes.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Cliente não encontrado.' });
    }

    // 2. Buscar histórico de cobranças/faturas
    const cobrancasRes = await pool.query(
      'SELECT id, valor, status, data_emissao, data_pagamento, descricao FROM cobrancas WHERE cliente_id = $1 ORDER BY data_emissao DESC',
      [clienteId]
    );

    // 3. Consolidar o pacote de portabilidade
    const dadosPortabilidade = {
      titular: clienteRes.rows[0],
      historicoFinanceiro: cobrancasRes.rows.length > 0 ? cobrancasRes.rows : [],
      exportadoEm: new Date().toISOString(),
      versaoSchema: '1.0'
    };

    // 4. Registrar auditoria da exportação (LGPD)
    await registrarLog(
      req.user.userId || req.user.id,
      `Cliente solicitou portabilidade e exportou seus dados (LGPD C-05)`,
      'PORTABILIDADE_DADOS',
      clienteId
    );

    // 5. Retornar como arquivo JSON estruturado para download automático
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="meus-dados-lgpd-${clienteId}.json"`);
    return res.status(200).send(JSON.stringify(dadosPortabilidade, null, 2));

  } catch (err) {
    console.error('[GET /api/cliente/exportar-dados]', err);
    return res.status(500).json({ success: false, message: 'Erro ao gerar arquivo de portabilidade.' });
  }
});

export default router;
