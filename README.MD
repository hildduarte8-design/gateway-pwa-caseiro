# 👑 Gateway Imperial White-Label
> **O motor financeiro e de cobranças definitivo, focado em segurança de ponta e experiência do usuário (PWA).**
Para instruções de deploy, banco de dados e configuração do ambiente, consulte o nosso [Guia de Setup](SETUP.md).
---
## 🚀 Tecnologias Utilizadas (Stack)
* **Backend:** Node.js, Express
* **Banco de Dados:** PostgreSQL (via `pg`)
* **Validação e Sanitização:** Zod
* **Armazenamento de Mídia:** Cloudinary
* **Frontend/Interface:** React, Progressive Web App (PWA)
---
## 🛡️ Arquitetura de Segurança (Nível Sênior)
Este projeto foi submetido a um rigoroso *Code Review* e implementa defesas avançadas contra as principais vulnerabilidades da web:
* **Proteção contra Polyglot Uploads:** O upload de fotos de perfil não confia no *mimetype* enviado pelo cliente. Utilizamos a biblioteca `file-type` para ler os *Magic Bytes* do arquivo diretamente no buffer da memória. A extensão real descoberta é forçada no salvamento (via parâmetro `format` do Cloudinary), neutralizando scripts maliciosos disfarçados de imagem.
* **Blindagem contra Mass Assignment (Atribuição em Massa):** Todas as entradas de dados (criação e edição de clientes) são validadas através de schemas rígidos do **Zod**. Utilizamos o método `.strict()` para rejeitar sumariamente requisições que tentem injetar campos extras ou privilégios não autorizados (DoS por payload gigante e injeções acidentais).
* **Tratamento Resiliente de Concorrência (Race Conditions):** A lógica de criação de contas delega a restrição de duplicidade (Unique Constraint) diretamente ao motor do PostgreSQL. Em vez de realizar um `SELECT` prévio (sujeito a *Race Conditions*), o sistema intercepta o erro nativo do banco (`código 23505`), garantindo integridade transacional absoluta.
---
## 💸 Fluxo e Regras de Negócio das Cobranças
O sistema gerencia o ciclo de vida e a interface das faturas de forma dinâmica, garantindo clareza para o cliente final e evitando erros de faturamento:
### 🟠 Fatura Pendente
* Exibe destaque visual indicando a pendência e urgência.
* O botão principal **"Pagar Agora"** fica em evidência.
* O recibo definitivo permanece oculto até a liquidação.
### 🟢 Fatura Paga
* O estado visual transiciona automaticamente para pago (sucesso).
* O botão de pagamento é removido da interface para evitar pagamentos duplicados ou confusão.
* Renderiza condicionalmente o botão **"Ver Recibo"**, que aciona o comprovante oficial.
* Integração nativa com a **Web Share API**: Em dispositivos compatíveis (celulares e tablets), permite o compartilhamento rápido do recibo em PDF/Imagem direto para o WhatsApp ou outros aplicativos do sistema operacional.