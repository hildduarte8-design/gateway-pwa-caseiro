-- ==============================================================================
-- GATEWAY IMPERIAL - SCRIPT DE INICIALIZAÇÃO DO BANCO DE DADOS (POSTGRES)
-- ==============================================================================
-- Instruções: Copie todo este conteúdo, cole no seu SQL Editor e clique em Run.
-- ==============================================================================

-- ====== 1. CRIAÇÃO DE TABELAS ======

-- Tabela 1: Clientes
CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  subscription JSONB,
  criado_em TIMESTAMP DEFAULT NOW(),
  telefone VARCHAR(20),
  dia_vencimento INTEGER,
  servico_contratado VARCHAR(255),
  foto_url VARCHAR(500),
  deletado_em TIMESTAMP DEFAULT NULL
);

-- Tabela 2: Usuários (Autenticação)
CREATE TABLE IF NOT EXISTS usuarios (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  email VARCHAR(255) UNIQUE NOT NULL,
  senha_hash VARCHAR(255) NOT NULL,
  criado_em TIMESTAMP DEFAULT NOW(),
  role VARCHAR(50) NOT NULL CHECK (role IN ('cliente', 'gestor')),
  reset_token VARCHAR(255),
  reset_token_expira TIMESTAMP,
  token_version INTEGER DEFAULT 0
);

-- Tabela 3: Assinaturas de Web Push (Notificações)
CREATE TABLE IF NOT EXISTS web_push_subscriptions (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh VARCHAR(255) NOT NULL,
  auth VARCHAR(255) NOT NULL,
  subscription JSONB NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Tabela 4: Cobranças (Faturas)
CREATE TABLE IF NOT EXISTS cobrancas (
  id SERIAL PRIMARY KEY,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  valor DECIMAL(10, 2) NOT NULL,
  descricao TEXT,
  vencimento DATE,
  status VARCHAR(50) NOT NULL DEFAULT 'PENDENTE' CHECK (status IN ('PENDENTE', 'PAGA', 'ATRASADA', 'CANCELADA')),
  checkout_url TEXT,
  criado_em TIMESTAMP DEFAULT NOW()
);

-- Tabela 5: Logs de Auditoria (Segurança)
CREATE TABLE IF NOT EXISTS logs_auditoria (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  acao VARCHAR(100) NOT NULL,
  detalhes TEXT,
  criado_em TIMESTAMP DEFAULT NOW()
);

-- Tabela 6: Tokens de Convite (Sistema VIP / Patch #3)
CREATE TABLE IF NOT EXISTS invite_tokens (
  id SERIAL PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id) ON DELETE CASCADE,
  email VARCHAR(255) NOT NULL,
  criado_em TIMESTAMP DEFAULT NOW(),
  expira_em TIMESTAMP NOT NULL,
  usado BOOLEAN DEFAULT FALSE,
  usado_em TIMESTAMP,
  criado_por_gestor_id INTEGER REFERENCES usuarios(id) ON DELETE SET NULL
);


-- ====== 2. CRIAÇÃO DE ÍNDICES DE PERFORMANCE ======

-- Índices para Usuários
CREATE INDEX IF NOT EXISTS idx_usuarios_cliente_id ON usuarios(cliente_id);
CREATE INDEX IF NOT EXISTS idx_usuarios_email ON usuarios(email);
CREATE INDEX IF NOT EXISTS idx_usuarios_role ON usuarios(role);

-- Índices para Clientes
CREATE INDEX IF NOT EXISTS idx_clientes_nome ON clientes(nome);
CREATE INDEX IF NOT EXISTS idx_clientes_ativos ON clientes(id) WHERE deletado_em IS NULL;

-- Índices para Cobranças
CREATE INDEX IF NOT EXISTS idx_cobrancas_cliente_id ON cobrancas(cliente_id);
CREATE INDEX IF NOT EXISTS idx_cobrancas_status ON cobrancas(status);
CREATE INDEX IF NOT EXISTS idx_cobrancas_vencimento ON cobrancas(vencimento);

-- Índices para Logs
CREATE INDEX IF NOT EXISTS idx_logs_auditoria_usuario_id ON logs_auditoria(usuario_id);
CREATE INDEX IF NOT EXISTS idx_logs_auditoria_criado_em ON logs_auditoria(criado_em);

-- Índices para Tokens de Convite
CREATE INDEX IF NOT EXISTS idx_invite_tokens_token ON invite_tokens(token);
CREATE INDEX IF NOT EXISTS idx_invite_tokens_cliente_id ON invite_tokens(cliente_id);
CREATE INDEX IF NOT EXISTS idx_invite_tokens_expira_em ON invite_tokens(expira_em);

-- Índices para Web Push
CREATE INDEX IF NOT EXISTS idx_web_push_subscriptions_customer_id ON web_push_subscriptions(customer_id);
