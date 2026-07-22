import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { pool } from '../db.js';
import { AsaasAdapter } from './payment/AsaasAdapter.js';

// ============================================
// SECRET DO JWT — SEM FALLBACK FRACO
// ============================================
const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error(
    'JWT_SECRET não configurado nas variáveis de ambiente. ' +
    'Defina JWT_SECRET no Render antes de subir o servidor.'
  );
}

const SALT_ROUNDS = 10;

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function atualizarFotoPerfil(clienteId, fotoUrl) {
  const { rows } = await pool.query(
    `UPDATE clientes SET foto_url = $1 WHERE id = $2 RETURNING id, foto_url`,
    [fotoUrl, clienteId]
  );
  return rows[0];
}

export async function registrarUsuario({ clienteId, email, senha }) {
  const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);
  const { rows } = await pool.query(
    `INSERT INTO usuarios (cliente_id, email, senha_hash)
     VALUES ($1, $2, $3)
     RETURNING id, cliente_id, email, criado_em`,
    [clienteId, email, senhaHash]
  );
  return rows[0];
}

export async function loginUsuario({ email, senha }) {
  const { rows } = await pool.query(
    `SELECT u.id, u.email, u.senha_hash, u.cliente_id, u.role, u.token_version,
            c.nome, c.telefone, c.servico_contratado, c.dia_vencimento, c.foto_url
     FROM usuarios u
     JOIN clientes c ON u.cliente_id = c.id
     WHERE u.email = $1`,
    [email]
  );
  if (rows.length === 0) {
    throw new Error('Email ou senha inválidos.');
  }
  const usuario = rows[0];
  const senhaValida = await bcrypt.compare(senha, usuario.senha_hash);
  if (!senhaValida) {
    throw new Error('Email ou senha inválidos.');
  }
  const token = jwt.sign(
    {
      userId: usuario.id,
      clienteId: usuario.cliente_id,
      email: usuario.email,
      role: usuario.role,
      tokenVersion: usuario.token_version,
    },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
  return {
    token,
    usuario: {
      id: usuario.id,
      email: usuario.email,
      clienteId: usuario.cliente_id,
      nome: usuario.nome,
      telefone: usuario.telefone,
      servicoContratado: usuario.servico_contratado,
      diaVencimento: usuario.dia_vencimento,
      fotoUrl: usuario.foto_url,
      role: usuario.role,
    },
  };
}

export async function verificarToken(token) {
  const payload = jwt.verify(token, JWT_SECRET);

  const { rows } = await pool.query(
    `SELECT token_version FROM usuarios WHERE id = $1`,
    [payload.userId]
  );

  if (rows.length === 0) {
    throw new Error('Usuário não encontrado.');
  }

  if (rows[0].token_version !== payload.tokenVersion) {
    throw new Error('Token revogado. Faça login novamente.');
  }

  return payload;
}

export async function revogarTokens(usuarioId) {
  await pool.query(
    `UPDATE usuarios SET token_version = token_version + 1 WHERE id = $1`,
    [usuarioId]
  );
}

// ============================================
// ADMIN — LISTAR TODOS OS CLIENTES
// ============================================
export async function listarClientes(incluirDesativados = false) {
  const filtro = incluirDesativados ? '' : 'WHERE c.deletado_em IS NULL';

  const { rows } = await pool.query(`
    SELECT c.id, c.nome, c.telefone, c.servico_contratado as "servicoContratado",
           c.dia_vencimento as "diaVencimento", c.foto_url as "fotoUrl", c.subscription,
           c.deletado_em as "deletadoEm",
           c.asaas_customer_id as "asaasCustomerId",
           c.cpf_cnpj as "cpfCnpj",
           c.valor_mensalidade as "valorMensalidade",
           u.email, u.id as "usuarioId",
           EXISTS (
             SELECT 1 FROM cobrancas cb WHERE cb.cliente_id = c.id AND cb.status = 'ATRASADA'
           ) as "temCobrancaAtrasada"
    FROM clientes c
    LEFT JOIN usuarios u ON u.cliente_id = c.id
    ${filtro}
    ORDER BY c.nome ASC
  `);
  return rows;
}

// ============================================
// ADMIN — EDITAR CLIENTE (Com Sincronização Segura Asaas)
// ============================================
export async function editarCliente(clienteId, { nome, telefone, servicoContratado, diaVencimento, subscription, cpfCnpj, valorMensalidade }) {
  const subscriptionSerialized = subscription ? JSON.stringify(subscription) : null;

  // 1. Segurança: Busca os IDs do Asaas para saber o que precisa ser atualizado lá
  const busca = await pool.query(
    `SELECT asaas_customer_id, asaas_subscription_id FROM clientes WHERE id = $1 AND deletado_em IS NULL`,
    [clienteId]
  );

  if (busca.rows.length === 0) {
    throw new Error('Cliente não encontrado ou está desativado.');
  }

  const { asaas_customer_id, asaas_subscription_id } = busca.rows[0];

  // 2. Segurança de Sincronismo: Atualiza Asaas PRIMEIRO. Se falhar, aborta tudo.
  try {
    const adapter = new AsaasAdapter(process.env.ASAAS_API_KEY);

    // Se o cliente existe no Asaas e estamos mudando dados pessoais
    if (asaas_customer_id && (nome || telefone || cpfCnpj)) {
      await adapter.atualizarCustomer(asaas_customer_id, { nome, telefone, cpfCnpj });
    }

    // Se o cliente tem assinatura no Asaas e estamos mudando valores de cobrança
    if (asaas_subscription_id && (valorMensalidade || diaVencimento)) {
      await adapter.atualizarSubscription(asaas_subscription_id, { valorMensalidade, diaVencimento });
    }
  } catch (error) {
    console.error('[editarCliente] Erro de sincronização Asaas:', error.message);
    throw new Error('Falha de segurança/comunicação com o Asaas. Nenhuma alteração foi salva para evitar que seu painel mostre um valor e o Asaas cobre outro.');
  }

  // 3. Se o Asaas deu OK, atualizamos o banco de dados local com proteção contra SQL Injection
  const { rows } = await pool.query(
    `UPDATE clientes
     SET nome = COALESCE($1, nome),
         telefone = COALESCE($2, telefone),
         servico_contratado = COALESCE($3, servico_contratado),
         dia_vencimento = COALESCE($4, dia_vencimento),
         subscription = COALESCE($5, subscription),
         cpf_cnpj = COALESCE($6, cpf_cnpj),
         valor_mensalidade = COALESCE($7, valor_mensalidade)
     WHERE id = $8
     RETURNING id, nome, telefone, servico_contratado as "servicoContratado", dia_vencimento as "diaVencimento", valor_mensalidade as "valorMensalidade"`,
    [nome, telefone, servicoContratado, diaVencimento, subscriptionSerialized, cpfCnpj, valorMensalidade, clienteId]
  );

  return rows[0];
}

// ============================================
// ADMIN — REMOVER CLIENTE - SOFT DELETE (e usuário/cobranças em cascata)
// ============================================
export async function removerCliente(clienteId) {
  const { rows } = await pool.query(
    `SELECT asaas_subscription_id FROM clientes WHERE id = $1 AND deletado_em IS NULL`,
    [clienteId]
  );

  if (rows.length === 0) {
    throw new Error('Cliente não encontrado ou já está desativado.');
  }

  const asaasSubscriptionId = rows[0].asaas_subscription_id;

  if (asaasSubscriptionId) {
    try {
      const adapter = new AsaasAdapter(process.env.ASAAS_API_KEY);
      await adapter.cancelarSubscription(asaasSubscriptionId);
      console.log(`[removerCliente] ✅ Subscription ${asaasSubscriptionId} cancelada no Asaas`);
    } catch (error) {
      console.warn(`[removerCliente] ⚠️ Erro ao cancelar subscription no Asaas: ${error.message}`);
      console.warn('[removerCliente] ⚠️ Continuando com soft-delete local mesmo assim...');
    }
  }

  await pool.query(
    `UPDATE clientes SET deletado_em = NOW() WHERE id = $1`,
    [clienteId]
  );

  console.log(`[removerCliente] ✅ Cliente ${clienteId} marcado como deletado localmente`);
  return true;
}

// ============================================
// ADMIN — REATIVAR CLIENTE (desfaz soft-delete E reativa assinatura Asaas)
// ============================================
export async function reativarCliente(clienteId) {
  // 1. Busca o cliente desativado e seus dados Asaas
  const { rows } = await pool.query(
    `SELECT id, nome, asaas_subscription_id, asaas_customer_id, cpf_cnpj, valor_mensalidade, dia_vencimento, servico_contratado
     FROM clientes WHERE id = $1 AND deletado_em IS NOT NULL`,
    [clienteId]
  );

  if (rows.length === 0) {
    throw new Error('Cliente não encontrado ou já está ativo.');
  }

  const cliente = rows[0];
  let novoSubscriptionId = cliente.asaas_subscription_id;

  // 2. Se o cliente tinha uma assinatura, tenta reativá-la no Asaas
  if (cliente.asaas_subscription_id) {
    const adapter = new AsaasAdapter(process.env.ASAAS_API_KEY);

    try {
      // Primeiro tenta REATIVAR a assinatura existente (caso ainda exista, apenas inativa)
      await adapter.reativarSubscription(cliente.asaas_subscription_id);
      console.log(`[reativarCliente] ✅ Assinatura reativada no Asaas para cliente ${cliente.nome}`);
    } catch (error) {
      console.warn(`[reativarCliente] ⚠️ Não foi possível reativar assinatura antiga: ${error.message}`);
      console.log(`[reativarCliente] 🔄 Tentando criar NOVA assinatura (a antiga foi cancelada/deletada)...`);

      // 🔧 Se falhar (porque a assinatura foi CANCELADA/DELETADA), cria uma NOVA
      if (cliente.asaas_customer_id && cliente.valor_mensalidade && cliente.dia_vencimento) {
        try {
          const novaSubscription = await adapter.criarNovaSubscription({
            customerId: cliente.asaas_customer_id,
            valorMensalidade: cliente.valor_mensalidade,
            diaVencimento: cliente.dia_vencimento,
            descricao: cliente.servico_contratado || 'Mensalidade - Reativação',
          });

          novoSubscriptionId = novaSubscription.asaasSubscriptionId;
          console.log(`[reativarCliente] ✅ Nova assinatura criada: ${novoSubscriptionId}`);
        } catch (criarError) {
          console.error(`[reativarCliente] ❌ Falha ao criar nova assinatura:`, criarError.message);
          console.warn(`[reativarCliente] ⚠️ Cliente será reativado localmente, mas SEM assinatura no Asaas. Ação manual necessária.`);
        }
      } else {
        console.warn(`[reativarCliente] ⚠️ Faltam dados (customerId/valor/dia) para recriar assinatura de ${cliente.nome}`);
      }
    }
  }

  // 3. Reativa o cliente localmente, atualizando o subscription_id se foi recriado
  const { rows: reativatedRows } = await pool.query(
    `UPDATE clientes 
     SET deletado_em = NULL, asaas_subscription_id = $1
     WHERE id = $2
     RETURNING id, nome, subscription, asaas_subscription_id`,
    [novoSubscriptionId, clienteId]
  );

  return reativatedRows[0];
}
// ============================================
// RECUPERAÇÃO DE SENHA — GERAR TOKEN
// ============================================
export async function gerarTokenRecuperacao(email) {
  const { rows } = await pool.query(`SELECT id, email FROM usuarios WHERE email = $1`, [email]);
  if (rows.length === 0) {
    return null;
  }
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expira = new Date(Date.now() + 60 * 60 * 1000);

  await pool.query(
    `UPDATE usuarios SET reset_token = $1, reset_token_expira = $2 WHERE id = $3`,
    [tokenHash, expira, rows[0].id]
  );

  return { token, email: rows[0].email };
}

// ============================================
// RECUPERAÇÃO DE SENHA — REDEFINIR COM O TOKEN
// ============================================
export async function redefinirSenhaComToken(token, novaSenha) {
  const tokenHash = hashToken(token);
  const { rows } = await pool.query(
    `SELECT id, reset_token_expira FROM usuarios WHERE reset_token = $1`,
    [tokenHash]
  );
  if (rows.length === 0) {
    throw new Error('Link inválido ou já utilizado.');
  }
  const usuario = rows[0];
  if (new Date(usuario.reset_token_expira) < new Date()) {
    throw new Error('Link expirado. Solicite um novo.');
  }

  const novaSenhaHash = await bcrypt.hash(novaSenha, SALT_ROUNDS);
  await pool.query(
    `UPDATE usuarios
     SET senha_hash = $1, reset_token = NULL, reset_token_expira = NULL, token_version = token_version + 1
     WHERE id = $2`,
    [novaSenhaHash, usuario.id]
  );
  return true;
}

// ============================================
// TROCAR SENHA
// ============================================
export async function trocarSenha(usuarioId, senhaAtual, novaSenha) {
  const { rows } = await pool.query(
    `SELECT senha_hash FROM usuarios WHERE id = $1`,
    [usuarioId]
  );
  if (rows.length === 0) {
    throw new Error('Usuário não encontrado.');
  }
  const senhaValida = await bcrypt.compare(senhaAtual, rows[0].senha_hash);
  if (!senhaValida) {
    throw new Error('Senha atual incorreta.');
  }
  const novaSenhaHash = await bcrypt.hash(novaSenha, SALT_ROUNDS);
  await pool.query(
    `UPDATE usuarios SET senha_hash = $1, token_version = token_version + 1 WHERE id = $2`,
    [novaSenhaHash, usuarioId]
  );
  return true;
}

// ============================================
// ADMIN — CRIAR CLIENTE + USUÁRIO (CONTA COMPLETA)
// Agora também cria customer + assinatura recorrente no Asaas,
// se vierem cpfCnpj + valorMensalidade + diaVencimento.
// ============================================
export async function criarClienteComUsuario({ nome, telefone, servicoContratado, diaVencimento, email, senha, subscription, cpfCnpj, valorMensalidade }) {
  const subscriptionJson = JSON.stringify(subscription || 'ativa');

  const clienteResult = await pool.query(
    `INSERT INTO clientes (nome, telefone, servico_contratado, dia_vencimento, subscription, cpf_cnpj, valor_mensalidade)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
    [nome, telefone || '', servicoContratado || null, diaVencimento || null, subscriptionJson, cpfCnpj || null, valorMensalidade || null]
  );
  const clienteId = clienteResult.rows[0].id;

  const senhaHash = await bcrypt.hash(senha, SALT_ROUNDS);
  const usuarioResult = await pool.query(
    `INSERT INTO usuarios (cliente_id, email, senha_hash)
     VALUES ($1, $2, $3) RETURNING id, cliente_id, email`,
    [clienteId, email, senhaHash]
  );

  // 👉 Integração Asaas — só roda se veio CPF/CNPJ + valor da mensalidade + dia de vencimento
  let asaasInfo = null;
  if (cpfCnpj && valorMensalidade && diaVencimento) {
    try {
      const adapter = new AsaasAdapter(process.env.ASAAS_API_KEY);
      asaasInfo = await adapter.createCustomerAndSubscription({
        clienteId, nome, telefone, cpfCnpj, valorMensalidade, diaVencimento,
        descricao: servicoContratado || 'Mensalidade - Rastreamento Veicular',
      });
      await pool.query(
        `UPDATE clientes SET asaas_customer_id = $1, asaas_subscription_id = $2 WHERE id = $3`,
        [asaasInfo.asaasCustomerId, asaasInfo.asaasSubscriptionId, clienteId]
      );
    } catch (err) {
      // Não derruba o cadastro do cliente se o Asaas falhar — mas avisa claramente na resposta.
      console.error('[criarClienteComUsuario] Cliente criado, mas Asaas falhou:', err.message);
      asaasInfo = { erro: err.message };
    }
  }

  return { cliente: { id: clienteId, nome }, usuario: usuarioResult.rows[0], asaas: asaasInfo };
}

// ============================================
// ADMIN — REATIVAR ASSINATURA COM NOVO DIA DE VENCIMENTO
// ============================================
export async function reativarComNovaData(clienteId, diaVencimento, valorMensalidade) {
  // 1. Busca o cliente e seus dados Asaas (incluindo dados pra recriar assinatura se precisar)
  const { rows } = await pool.query(
    `SELECT id, nome, asaas_subscription_id, asaas_customer_id, valor_mensalidade,
            servico_contratado, subscription
     FROM clientes WHERE id = $1`,
    [clienteId]
  );
  if (rows.length === 0) {
    throw new Error('Cliente não encontrado.');
  }
  const cliente = rows[0];
  if (!cliente.asaas_subscription_id) {
    throw new Error('Este cliente não possui assinatura Asaas configurada.');
  }

  // Se um novo valor foi informado, usa ele pra recriação; senão, mantém o valor atual do cliente
  const valorParaRecriar = valorMensalidade || cliente.valor_mensalidade;

  let novoSubscriptionId = cliente.asaas_subscription_id;
  const adapter = new AsaasAdapter(process.env.ASAAS_API_KEY);

  // 2. Tenta reativar a assinatura EXISTENTE com o novo dia (e novo valor, se veio)
  try {
    await adapter.reativarSubscription(cliente.asaas_subscription_id);
    await adapter.atualizarSubscription(cliente.asaas_subscription_id, { diaVencimento, valorMensalidade });
    console.log(`[reativarComNovaData] ✅ Assinatura reativada e atualizada para cliente ${cliente.nome}`);
  } catch (error) {
    // 3. Se a assinatura antiga não pode mais ser atualizada/reativada (ex: já finalizada),
    //    cria uma NOVA assinatura — igual o fallback que já funciona em reativarCliente()
    console.warn(`[reativarComNovaData] ⚠️ Não foi possível reativar assinatura antiga: ${error.message}`);
    console.log(`[reativarComNovaData] 🔄 Tentando criar NOVA assinatura com o novo dia...`);
    if (cliente.asaas_customer_id && valorParaRecriar) {
      try {
        const novaSubscription = await adapter.criarNovaSubscription({
          customerId: cliente.asaas_customer_id,
          valorMensalidade: valorParaRecriar,
          diaVencimento,
          descricao: cliente.servico_contratado || 'Mensalidade - Reativação',
        });
        novoSubscriptionId = novaSubscription.asaasSubscriptionId;
        console.log(`[reativarComNovaData] ✅ Nova assinatura criada: ${novoSubscriptionId}`);
      } catch (criarError) {
        console.error(`[reativarComNovaData] ❌ Falha ao criar nova assinatura:`, criarError.message);
        throw new Error(`Não foi possível criar nova assinatura no Asaas: ${criarError.message}`);
      }
    } else {
      throw new Error('Faltam dados do cliente (customerId/valor) pra recriar a assinatura no Asaas.');
    }
  }

  // 4. Atualiza o banco local: reativa (deletado_em = NULL), marca 'ativa',
  //    atualiza dia de vencimento, subscription_id (caso recriado) e valor (se foi enviado um novo)
  const { rows: reativatedRows } = await pool.query(
    `UPDATE clientes 
     SET deletado_em = NULL,
         subscription = $1,
         dia_vencimento = $2,
         asaas_subscription_id = $3,
         valor_mensalidade = COALESCE($4, valor_mensalidade)
     WHERE id = $5
     RETURNING id, nome, subscription, dia_vencimento, asaas_subscription_id, valor_mensalidade`,
    [JSON.stringify('ativa'), diaVencimento, novoSubscriptionId, valorMensalidade || null, clienteId]
  );

  return reativatedRows[0];
}

// ============================================
// ADMIN — EXPURGAR CLIENTE (LGPD - DIREITO AO ESQUECIMENTO)
// ============================================
export async function expurgarCliente(clienteId) {
  console.log(`[expurgarCliente] Iniciando processo irreversível de exclusão LGPD para o cliente ${clienteId}`);

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    // 1. Apaga permanentemente a conta de acesso do usuário
    await client.query(`DELETE FROM usuarios WHERE cliente_id = $1`, [clienteId]);
    
    // Tenta apagar os tokens de convite (se a tabela não existir, apenas segue em frente)
    try {
      await client.query(`DELETE FROM invite_tokens WHERE cliente_id = $1`, [clienteId]);
    } catch (e) {
      console.warn(`[expurgarCliente] Aviso: Tabela invite_tokens inexistente ou vazia. Ignorando...`);
    }

    // Tenta apagar as inscrições de Push (que causaram o erro anterior)
    try {
      await client.query(`DELETE FROM web_push_subscriptions WHERE customer_id = $1`, [clienteId]);
    } catch (e) {
      console.warn(`[expurgarCliente] Aviso: Tabela web_push_subscriptions não existe. Ignorando...`);
    }
    
    console.log(`[expurgarCliente] Acessos e webhooks isolados limpos`);

    // 2. Avalia a regra de retenção de 5 anos para faturas
    const { rows: cobrancasRows } = await client.query(
      `SELECT COUNT(*) as qtd FROM cobrancas WHERE cliente_id = $1 AND vencimento >= (NOW() - INTERVAL '5 years')`,
      [clienteId]
    );

    // 3. Anonimiza os dados do cliente para preservar a integridade referencial do banco
    await client.query(
      `UPDATE clientes 
       SET nome = '[DADOS EXCLUÍDOS - LGPD]', 
           telefone = NULL, 
           cpf_cnpj = NULL, 
           foto_url = NULL, 
           asaas_subscription_id = NULL,
           servico_contratado = 'Registro Anonimizado',
           deletado_em = NOW()
       WHERE id = $1`,
      [clienteId]
    );
    console.log(`[expurgarCliente] Dados cadastrais e PII anonimizados com sucesso`);

    // 4. Se não houver cobranças recentes, apaga tudo definitivamente
    if (parseInt(cobrancasRows[0].qtd, 10) === 0) {
      await client.query(`DELETE FROM cobrancas WHERE cliente_id = $1`, [clienteId]);
      await client.query(`DELETE FROM clientes WHERE id = $1`, [clienteId]);
      console.log(`[expurgarCliente] Registros sem obrigações fiscais foram purgados do banco de dados`);
    } else {
       console.log(`[expurgarCliente] O cliente possui transações nos últimos 5 anos. Dados financeiros retidos por obrigação fiscal, dados pessoais anonimizados.`);
    }

    await client.query('COMMIT');
    console.log(`[expurgarCliente] ✅ Expurgo LGPD concluído.`);
    return true;

  } catch (error) {
    await client.query('ROLLBACK');
    console.error(`[expurgarCliente] ❌ Erro durante expurgo LGPD, rollback executado:`, error.message);
    throw new Error('Falha ao aplicar direito ao esquecimento. Nenhuma alteração foi realizada.');
  } finally {
    client.release();
  }
}
