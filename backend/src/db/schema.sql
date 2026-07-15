CREATE TABLE IF NOT EXISTS clientes (
  id SERIAL PRIMARY KEY,
  nome TEXT NOT NULL,
  subscription JSONB NOT NULL,
  criado_em TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id SERIAL PRIMARY KEY,
  customer_id TEXT,
  endpoint TEXT UNIQUE NOT NULL,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  subscription JSONB NOT NULL,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS cobrancas (
  id SERIAL PRIMARY KEY,
  cliente_id INT,
  valor DECIMAL(10,2) NOT NULL,
  descricao TEXT,
  status TEXT DEFAULT 'PENDENTE',
  criado_em TIMESTAMP DEFAULT NOW(),
  checkout_url TEXT,
  pix_copia_cola TEXT
);
