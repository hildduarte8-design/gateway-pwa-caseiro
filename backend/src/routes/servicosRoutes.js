// backend/src/routes/servicosRoutes.js
import express from 'express';
import { pool } from '../db.js';
import { autenticar, exigirGestor, registrarLog } from '../middlewares/authMiddleware.js';
import { servicoSchema } from '../validations/servicoSchema.js';

const router = express.Router();

// ============ LISTAR TODOS OS SERVIÇOS (ATIVOS) ============
// GET /api/servicos
router.get('/', autenticar, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nome, preco, descricao, ativo, criado_em FROM servicos WHERE ativo = true ORDER BY criado_em DESC'
    );
    res.json({ data: result.rows });
  } catch (err) {
    console.error('Erro ao listar serviços:', err);
    res.status(500).json({ erro: 'Erro ao listar serviços' });
  }
});

// ============ LISTAR CLIENTES DE UM SERVIÇO ESPECÍFICO ============
// GET /api/servicos/:id/clientes
router.get('/:id/clientes', autenticar, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Agora a busca pega tanto os clientes com o ID novo quanto os clientes antigos vinculados pelo nome
    const { rows } = await pool.query(
      `SELECT id, nome, telefone, dia_vencimento 
       FROM clientes 
       WHERE (servico_id = $1 OR servico_contratado = (SELECT nome FROM servicos WHERE id = $1)) 
       AND deletado_em IS NULL 
       ORDER BY nome ASC`,
      [id]
    );
    
    res.json({ data: rows });
  } catch (err) {
    console.error('Erro ao buscar clientes do serviço:', err);
    res.status(500).json({ erro: 'Erro ao buscar clientes do serviço' });
  }
});

// ============ LISTAR TODOS (INCLUINDO INATIVOS) ============
// GET /api/servicos/todos
router.get('/todos', autenticar, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nome, preco, descricao, ativo, criado_em FROM servicos ORDER BY criado_em DESC'
    );
    res.json({ data: result.rows });
  } catch (err) {
    console.error('Erro ao listar todos os serviços:', err);
    res.status(500).json({ erro: 'Erro ao listar serviços' });
  }
});

// ============ CRIAR SERVIÇO ============
// POST /api/servicos
router.post('/', autenticar, exigirGestor, async (req, res) => {
  try {
    // Validação com Zod mantendo o padrão claro
    const validacao = servicoSchema.safeParse(req.body);
    if (!validacao.success) {
      const primeiroErro = validacao.error.errors[0]?.message || 'Dados inválidos';
      return res.status(400).json({ erro: primeiroErro });
    }

    const { nome, preco, descricao } = validacao.data;

    // Verificar se serviço com mesmo nome já existe
    const existente = await pool.query('SELECT id FROM servicos WHERE nome = $1 AND ativo = true', [nome]);
    if (existente.rows.length > 0) {
      return res.status(400).json({ erro: 'Serviço com este nome já existe' });
    }

    const result = await pool.query(
      'INSERT INTO servicos (nome, preco, descricao, ativo) VALUES ($1, $2, $3, true) RETURNING id, nome, preco, descricao, ativo, criado_em',
      [nome, preco, descricao || null]
    );

    await registrarLog(req.user.userId, `Criou serviço: ${nome}`, 'servico_criado', null);

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    console.error('Erro ao criar serviço:', err);
    res.status(500).json({ erro: 'Erro ao criar serviço' });
  }
});

// ============ EDITAR SERVIÇO ============
// PUT /api/servicos/:id
router.put('/:id', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;

    // Validação com Zod
    const validacao = servicoSchema.safeParse(req.body);
    if (!validacao.success) {
      const primeiroErro = validacao.error.errors[0]?.message || 'Dados inválidos';
      return res.status(400).json({ erro: primeiroErro });
    }

    const { nome, preco, descricao, ativo } = validacao.data;

    // Verificar se nome já existe (outro serviço ativo)
    const existente = await pool.query(
      'SELECT id FROM servicos WHERE nome = $1 AND id != $2 AND ativo = true',
      [nome, id]
    );
    if (existente.rows.length > 0) {
      return res.status(400).json({ erro: 'Outro serviço com este nome já existe' });
    }

    const result = await pool.query(
      'UPDATE servicos SET nome = $1, preco = $2, descricao = $3, ativo = $4, atualizado_em = NOW() WHERE id = $5 RETURNING id, nome, preco, descricao, ativo, criado_em',
      [nome, preco, descricao || null, ativo !== false, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Serviço não encontrado' });
    }

    await registrarLog(req.user.userId, `Editou serviço ID ${id}`, 'servico_editado', null);

    res.json({ data: result.rows[0] });
  } catch (err) {
    console.error('Erro ao editar serviço:', err);
    res.status(500).json({ erro: 'Erro ao editar serviço' });
  }
});

// ============ DELETAR SERVIÇO (soft-delete) ============
// DELETE /api/servicos/:id
router.delete('/:id', autenticar, exigirGestor, async (req, res) => {
  try {
    const { id } = req.params;

    // Verificar se tem clientes usando este serviço (checando tanto servico_id quanto o nome caso tenham sido salvos como string antigamente)
    const clientesComServico = await pool.query(
      `SELECT COUNT(*) as count FROM clientes 
       WHERE (servico_id = $1 OR servico_contratado = (SELECT nome FROM servicos WHERE id = $1)) 
       AND deletado_em IS NULL`,
      [id]
    );

    const totalVinculados = parseInt(clientesComServico.rows[0].count);

    if (totalVinculados > 0) {
      return res.status(400).json({
        erro: `Não é possível deletar este serviço pois há ${totalVinculados} cliente(s) ativo(s) associado(s) a ele.`
      });
    }

    // Soft-delete: marca como inativo
    const result = await pool.query(
      'UPDATE servicos SET ativo = false, atualizado_em = NOW() WHERE id = $1 RETURNING id, nome',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ erro: 'Serviço não encontrado' });
    }

    await registrarLog(req.user.userId, `Desativou serviço ID ${id}`, 'servico_removido', null);

    res.json({ data: { message: 'Serviço deletado com sucesso', servico: result.rows[0] } });
  } catch (err) {
    console.error('Erro ao deletar serviço:', err);
    res.status(500).json({ erro: 'Erro ao deletar serviço' });
  }
});

export default router;
