// backend/src/routes/authRoutes.js
import express from 'express';
// Removidos os limiters antigos de security.js. O upload foi mantido.
import { upload } from '../middlewares/security.js'; 
import { autenticar } from '../middlewares/authMiddleware.js';
import {
  loginUsuario,
  atualizarFotoPerfil,
  trocarSenha,
  definirSenhaComToken,
  gerarTokenRecuperacao,
  redefinirSenhaComToken,
} from '../services/authService.js';
import { pool } from '../db.js';
// Importação do nosso novo middleware de segurança
import { authLimiter } from '../middlewares/rateLimitMiddleware.js';

const router = express.Router();

// ============ ROTAS PÚBLICAS (sem autenticação) ============

// LOGIN (Protegido por Rate Limit: máx 10 tentativas a cada 15 min por IP)
router.post('/login', authLimiter, async (req, res) => {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) {
      return res.status(400).json({ message: 'Email e senha são obrigatórios.' });
    }

    const resultado = await loginUsuario({ email, senha });

    // Atualiza status para 'ativo' ao fazer login
    await pool.query(
      'UPDATE usuarios SET status = $1 WHERE id = $2',
      ['ativo', resultado.usuario.id]
    );

    res.json({ message: 'Login realizado com sucesso.', ...resultado });
  } catch (err) {
    console.error('[POST /api/auth/login]', err);
    res.status(401).json({ message: err.message || 'Erro ao realizar login.' });
  }
});

// ESQUECI SENHA (Protegido contra envio massivo de e-mails de recuperação)
router.post('/esqueci-senha', authLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email é obrigatório.' });
    }

    await gerarTokenRecuperacao(email);

    // Resposta genérica por segurança (não revela se email existe)
    res.json({
      message: 'Se este email estiver cadastrado, você receberá um link de recuperação em instantes.',
    });
  } catch (err) {
    console.error('[POST /api/auth/esqueci-senha]', err);
    res.status(500).json({ message: 'Erro ao processar solicitação.' });
  }
});

// DEFINIR SENHA INICIAL (via token de primeiro acesso)
router.post('/definir-senha-inicial', authLimiter, async (req, res) => {
  try {
    const { token, novaSenha } = req.body;
    if (!token || !novaSenha) {
      return res.status(400).json({ message: 'Dados incompletos.' });
    }

    const resultado = await definirSenhaComToken(token, novaSenha);
    res.json(resultado);
  } catch (err) {
    console.error('[POST /api/auth/definir-senha-inicial]', err);
    res.status(400).json({ message: err.message || 'Não foi possível definir a senha.' });
  }
});

// REDEFINIR SENHA (via token de recuperação)
router.post('/redefinir-senha', authLimiter, async (req, res) => {
  try {
    const { token, novaSenha } = req.body;
    if (!token || !novaSenha) {
      return res.status(400).json({ message: 'Token e nova senha são obrigatórios.' });
    }

    if (novaSenha.length < 6) {
      return res.status(400).json({ message: 'A senha deve ter no mínimo 6 caracteres.' });
    }

    await redefinirSenhaComToken(token, novaSenha);
    res.json({ message: 'Senha redefinida com sucesso. Já pode fazer login.' });
  } catch (err) {
    console.error('[POST /api/auth/redefinir-senha]', err);
    res.status(500).json({ message: 'Erro ao redefinir senha.' });
  }
});

// ============ ROTAS PROTEGIDAS (com autenticação) ============

// BUSCAR PERFIL
router.get('/perfil', autenticar, async (req, res) => {
  try {
    const userId = req.user.userId;

    const { rows } = await pool.query(
      `SELECT u.id, u.email, u.cliente_id, u.role, u.primeiro_acesso,
              c.nome, c.telefone, c.foto_url, c.servico_contratado, c.dia_vencimento
       FROM usuarios u
       LEFT JOIN clientes c ON u.cliente_id = c.id
       WHERE u.id = $1`,
      [userId]
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    const usuario = rows[0];
    res.json({
      data: {
        id: usuario.id,
        email: usuario.email,
        clienteId: usuario.cliente_id,
        role: usuario.role,
        primeiroAcesso: usuario.primeiro_acesso,
        cliente: usuario.cliente_id
          ? {
              nome: usuario.nome,
              telefone: usuario.telefone,
              fotoUrl: usuario.foto_url,
              servicoContratado: usuario.servico_contratado,
              diaVencimento: usuario.dia_vencimento,
            }
          : null,
      },
    });
  } catch (err) {
    console.error('[GET /api/auth/perfil]', err);
    res.status(500).json({ message: 'Erro ao buscar perfil.' });
  }
});

// ATUALIZAR PERFIL (dados básicos)
router.put('/perfil', autenticar, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { nome, telefone } = req.body;

    if (!nome && !telefone) {
      return res.status(400).json({ message: 'Dados de atualização não fornecidos.' });
    }

    const updates = [];
    const values = [];
    let paramCount = 1;

    if (nome) {
      updates.push(`nome = $${paramCount++}`);
      values.push(nome);
    }
    if (telefone) {
      updates.push(`telefone = $${paramCount++}`);
      values.push(telefone);
    }

    values.push(userId);

    await pool.query(
      `UPDATE clientes SET ${updates.join(', ')} WHERE id = (SELECT cliente_id FROM usuarios WHERE id = $${paramCount})`,
      values
    );

    res.json({ message: 'Perfil atualizado com sucesso.' });
  } catch (err) {
    console.error('[PUT /api/auth/perfil]', err);
    res.status(500).json({ message: 'Erro ao atualizar perfil.' });
  }
});

// UPLOAD FOTO DE PERFIL
router.post('/foto', autenticar, upload.single('foto'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Nenhuma foto foi enviada.' });
    }

    const userId = req.user.userId;
    const resultado = await atualizarFotoPerfil(userId, req.file);

    res.json({
      message: 'Foto atualizada com sucesso.',
      data: { fotoUrl: resultado.fotoUrl },
    });
  } catch (err) {
    console.error('[POST /api/auth/foto]', err);
    res.status(500).json({ message: 'Erro ao fazer upload da foto.' });
  }
});

// TROCAR SENHA (usuário autenticado)
router.put('/senha', autenticar, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { senhaAtual, novaSenha } = req.body;

    if (!senhaAtual || !novaSenha) {
      return res.status(400).json({ message: 'Senha atual e nova senha são obrigatórias.' });
    }

    if (novaSenha.length < 8) {
      return res.status(400).json({ message: 'A nova senha deve ter no mínimo 8 caracteres.' });
    }

    await trocarSenha(userId, senhaAtual, novaSenha);
    res.json({ message: 'Senha alterada com sucesso.' });
  } catch (err) {
    console.error('[PUT /api/auth/senha]', err);
    res.status(400).json({ message: err.message || 'Erro ao alterar senha.' });
  }
});

// VERIFICAR TOKEN (útil pra persistência de sessão)
router.get('/verificar', autenticar, async (req, res) => {
  try {
    res.json({
      message: 'Token válido.',
      usuario: {
        id: req.user.userId,
        email: req.user.email,
        role: req.user.role,
      },
    });
  } catch (err) {
    console.error('[GET /api/auth/verificar]', err);
    res.status(401).json({ message: 'Token inválido.' });
  }
});

export default router;
