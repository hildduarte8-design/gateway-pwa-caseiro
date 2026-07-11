# Setup — Gateway Imperial White-Label

Bem-vindo ao Gateway Imperial! Este guia passo a passo foi feito para que você consiga colocar o seu sistema no ar em menos de 30 minutos, sem precisar ser um especialista em programação.

## Pré-requisitos

- [ ] Conta no Neon (Banco de Dados): https://neon.tech
- [ ] Conta no Render (Hospedagem do Backend): https://render.com
- [ ] Conta na Vercel (Hospedagem do Frontend): https://vercel.com
- [ ] Conta no Mercado Pago (Recebimentos): https://www.mercadopago.com.br

---

## 1. Preparar Banco de Dados (Neon Postgres)

1. Acesse o [Neon](https://console.neon.tech) e crie um novo projeto (ex: `gateway-meu-negocio`).
2. Vá até a aba **SQL Editor**.
3. Copie todo o conteúdo do arquivo `backend/database/schema.sql` deste projeto.
4. Cole no SQL Editor do Neon e clique em **Run**. Isso criará todas as tabelas mágicamente.
5. Volte ao Dashboard do Neon e copie a sua **Connection String** (DATABASE_URL). Guarde ela.

---

## 2. Configurar o Backend (Render)

1. Na pasta `backend`, renomeie o arquivo `.env.example` para `.env` e preencha as suas chaves (banco de dados, token do mercado pago, etc.).
2. Acesse o [Render](https://render.com) e clique em **New +** > **Web Service**.
3. Conecte o seu repositório do GitHub.
4. Configurações:
   - **Runtime:** Node
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
5. Na seção **Environment Variables**, adicione todas as chaves que você preencheu no seu `.env`.
6. Clique em **Create Web Service**. Ao finalizar, o Render te dará um link (ex: `https://seu-backend.onrender.com`). Guarde-o.

---

## 3. Configurar o Frontend (Vercel)

1. Na pasta `frontend`, renomeie o arquivo `.env.example` para `.env` e preencha com seus dados. 
2. **Atenção:** Na variável `VITE_API_URL`, coloque o link do backend que o Render acabou de te dar.
3. Acesse a [Vercel](https://vercel.com) e clique em **Add New** > **Project**.
4. Importe o seu repositório do GitHub.
5. Em **Framework Preset**, escolha **Vite**.
6. Em **Root Directory**, digite `frontend`.
7. Em **Environment Variables**, cole todas as variáveis do seu arquivo `.env` do frontend.
8. Clique em **Deploy**. A Vercel te dará o link final do seu sistema.

---

## 4. Atualizar o Backend com o link do Frontend

1. Volte ao Render, acesse as configurações do seu Web Service.
2. Atualize a variável de ambiente `FRONTEND_URL` com o link que a Vercel acabou de gerar.
3. Salve as mudanças (isso reiniciará o backend para aplicar a proteção de CORS corretamente).

---

## 5. Personalizar a Sua Marca (White-Label)

Para trocar o nome "Gateway Imperial" pelo nome e cores da sua empresa, você **não precisa editar código HTML**.

1. Vá até a Vercel, nas configurações do seu projeto (Settings > Environment Variables).
2. Adicione ou edite as variáveis visuais:
   - `VITE_APP_NAME` = Nome do Seu Negócio
   - `VITE_PRIMARY_COLOR` = #HexDaSuaCor
   - `VITE_COMPANY_EMAIL` = seu@email.com
3. Para trocar a logo, basta substituir as imagens `logo-gateway-imperial.png` e `favicon.ico` dentro da pasta `frontend/public/` pelos seus próprios arquivos, mantendo os mesmos nomes (ou atualizando no `.env`).

---

## 🎉 Sucesso!
O seu sistema está no ar, seguro e pronto para faturar. Altere a senha do primeiro usuário administrador imediatamente e faça um teste de cobrança de R$ 1,00 para validar o Mercado Pago.
