// backend/src/routes/authRoutes.js
import express from 'express';
import rateLimit from 'express-rate-limit';
import { 
  loginUsuario, 
  gerarTokenRecuperacao, 
  trocarSenhaInicial, 
  definirSenhaComToken, 
  redefinirSenhaComToken, 
  trocarSenha 
} from '../services/authService.js';
import { pool } from '../db.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Muitas tentativas de login. Tente novamente em alguns minutos.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// LOGIN
router.post('/login', loginLimiter, async (req, res) => {
  try {
    const { email, senha } = req.body;
    if (!email || !senha) {
      return res.status(400).json({ message: 'Email e senha são obrigatórios.' });
    }
    
    const resultado = await loginUsuario({ email, senha });
    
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

// ESQUECI SENHA
router.post('/esqueci-senha', loginLimiter, async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email é obrigatório.' });
    }

    const resultado = await gerarTokenRecuperacao(email);
    res.json({ message: 'Se este email estiver cadastrado, você receberá um link de recuperação em instantes.' });
  } catch (err) {
    console.error('[POST /api/auth/esqueci-senha]', err);
    res.status(500).json({ message: 'Erro ao processar solicitação.' });
  }
});

// DEFINIR SENHA INICIAL (TOKEN)
router.post('/definir-senha-inicial', async (req, res) => {
  try {
    const { token, novaSenha } = req.body;
    if (!token || !novaSenha) return res.status(400).json({ message: 'Dados incompletos.' });

    const resultado = await definirSenhaComToken(token, novaSenha);
    res.json(resultado);
  } catch (err) {
    res.status(400).json({ message: err.message || 'Não foi possível definir a senha.' });
  }
});

// REDEFINIR SENHA
router.post('/redefinir-senha', async (req, res) => {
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

// BUSCAR PERFIL
router.get('/perfil', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: 'Token não fornecido.' });
    const token = authHeader.split(' ')[1];
    
    // Importação dinâmica ou reutilização do verify token se necessário, 
    // mas mantendo simples para o seu fluxo:
    res.status(501).json({ message: 'Rota de perfil sendo migrada.' });
  } catch (err) {
    res.status(500).json({ message: 'Erro ao buscar perfil.' });
  }
});

export default router;
