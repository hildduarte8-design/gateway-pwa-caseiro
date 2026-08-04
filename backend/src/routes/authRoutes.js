// backend/src/routes/authRoutes.js
import express from 'express';
import { z } from 'zod';
import { upload } from '../middlewares/security.js';
import { autenticar } from '../middlewares/authMiddleware.js';
import { authLimiter } from '../middlewares/rateLimitMiddleware.js';
import {
  loginUsuario,
  atualizarFotoPerfil,
  trocarSenha,
  definirSenhaComToken,
  gerarTokenRecuperacao,
  redefinirSenhaComToken,
} from '../services/authService.js';
import { pool } from '../db.js';

const router = express.Router();

// ============ SCHEMAS DE VALIDAÇÃO (ZOD) ============

const loginSchema = z.object({
  email: z.string().email('Email inválido').trim().toLowerCase(),
  senha: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').max(255),
});

const esquecioSenhaSchema = z.object({
  email: z.string().email('Email inválido').trim().toLowerCase(),
});

const definirSenhaInicialSchema = z.object({
  token: z.string().min(1, 'Token é obrigatório').trim(),
  novaSenha: z.string().min(8, 'Senha deve ter no mínimo 8 caracteres').max(255),
  aceiteTermos: z.boolean().refine((val) => val === true, {
    message: 'Você deve aceitar os Termos de Uso e a Política de Privacidade para continuar.',
  }),
});

const redefinirSenhaSchema = z.object({
  token: z.string().min(1, 'Token é obrigatório').trim(),
  novaSenha: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres').max(255),
});

const atualizarPerfilSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter no mínimo 3 caracteres').optional(),
  telefone: z.string().regex(/^[\d\s\-()]+$/, 'Telefone inválido').optional(),
}).refine(
  (data) => data.nome || data.telefone,
  { message: 'Pelo menos um campo deve ser fornecido (nome ou telefone)' }
);

const trocarSenhaSchema = z.object({
  senhaAtual: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
  novaSenha: z.string().min(8, 'Nova senha deve ter no mínimo 8 caracteres').max(255),
});

// ============ MIDDLEWARE DE VALIDAÇÃO ZOD SEGURO ============
const validarSchema = (schema) => (req, res, next) => {
  try {
    const dadosValidados = schema.parse(req.body);
    req.body = dadosValidados;
    next();
  } catch (err) {
    if (err instanceof z.ZodError) {
      const erros = (err.errors || []).map((e) => ({
        campo: e.path ? e.path.join('.') : 'geral',
        mensagem: e.message,
      }));
      return res.status(400).json({ mensagem: 'Validação falhou', erros });
    }
    console.error('[Zod Validation Error]', err);
    return res.status(400).json({ mensagem: 'Erro ao validar dados', detalhe: err.message });
  }
};
// ============ MIDDLEWARE DE VALIDAÇÃO ZOD ============

const validarSchema = (schema) => (req, res, next) => {
  try {
    const dadosValidados = schema.parse(req.body);
    req.body = dadosValidados;
    next();
  } catch (err) {
    if (err instanceof z.ZodError) {
      const erros = err.errors.map((e) => ({
        campo: e.path.join('.'),
        mensagem: e.message,
      }));
      return res.status(400).json({ mensagem: 'Validação falhou', erros });
    }
    res.status(400).json({ mensagem: 'Erro ao validar dados' });
  }
};

// ============ ROTAS PÚBLICAS (sem autenticação) ============

// LOGIN (Protegido por Rate Limit: máx 10 tentativas a cada 15 min por IP)
router.post('/login', authLimiter, validarSchema(loginSchema), async (req, res) => {
  try {
    const { email, senha } = req.body;

    const resultado = await loginUsuario({ email, senha });
    
    // Verificar se o usuário está ativo E se o cliente não foi deletado
    const { rows } = await pool.query(
      `SELECT u.status, u.cliente_id, c.deletado_em 
       FROM usuarios u
       LEFT JOIN clientes c ON u.cliente_id = c.id
       WHERE u.id = $1`,
      [resultado.usuario.id]
    );

    if (!rows.length) {
      return res.status(401).json({
        message: 'Usuário não encontrado.',
      });
    }

    const usuario = rows[0];

    // Validar status do usuário
    if (usuario.status !== 'ativo') {
      return res.status(403).json({
        message: 'Usuário inativo. Contate o administrador.',
      });
    }

    // Validar se o cliente foi deletado (soft-delete)
    if (usuario.cliente_id && usuario.deletado_em !== null) {
      return res.status(403).json({
        message: 'Cliente desativado. Contate o administrador.',
      });
    }

    // ✅ REMOVIDO: UPDATE automático do status
    // O status agora é definido apenas no momento de criação/edição pelo Gestor

    res.json({ message: 'Login realizado com sucesso.', ...resultado });
  } catch (err) {
    console.error('[POST /api/auth/login]', err);
    res.status(401).json({ message: err.message || 'Erro ao realizar login.' });
  }
});

// ESQUECI SENHA (Protegido contra envio massivo de e-mails de recuperação)
router.post('/esqueci-senha', authLimiter, validarSchema(esquecioSenhaSchema), async (req, res) => {
  try {
    const { email } = req.body;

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
router.post('/definir-senha-inicial', authLimiter, validarSchema(definirSenhaInicialSchema), async (req, res) => {
  try {
    const { token, novaSenha, aceiteTermos } = req.body;

    // Passamos o aceiteTermos para o service
    const resultado = await definirSenhaComToken(token, novaSenha, aceiteTermos);
    res.json(resultado);
  } catch (err) {
    console.error('[POST /api/auth/definir-senha-inicial]', err);
    res.status(400).json({ message: err.message || 'Não foi possível definir a senha.' });
  }
});

// REDEFINIR SENHA (via token de recuperação)
router.post('/redefinir-senha', authLimiter, validarSchema(redefinirSenhaSchema), async (req, res) => {
  try {
    const { token, novaSenha } = req.body;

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
router.put('/perfil', autenticar, validarSchema(atualizarPerfilSchema), async (req, res) => {
  try {
    const userId = req.user.userId;
    const { nome, telefone } = req.body;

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
router.put('/senha', autenticar, validarSchema(trocarSenhaSchema), async (req, res) => {
  try {
    const userId = req.user.userId;
    const { senhaAtual, novaSenha } = req.body;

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
