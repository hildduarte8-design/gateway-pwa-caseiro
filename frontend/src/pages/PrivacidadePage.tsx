export function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-lg shadow-sm border border-gray-200">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Política de Privacidade — Gateway Imperial</h1>
        
        <div className="space-y-6 text-gray-700 leading-relaxed">
          <p>
            Saudações. O Gateway Imperial preza pela absoluta transparência e segurança na relação com seus parceiros e clientes. 
            Este decreto de privacidade estabelece, de forma clara e inequívoca, como zelamos por seus dados pessoais, 
            em estrita obediência à Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).
          </p>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Identidade do Controlador</h2>
            <p>
              A responsabilidade primária pela salvaguarda e tratamento dos seus dados pertence a:
            </p>
            <ul className="list-none mt-2 space-y-1 bg-gray-50 p-4 rounded-md border border-gray-100">
              <li><strong>Controlador:</strong> Hildcárlisson Santos Duarte</li>
              <li><strong>CNPJ:</strong> [INSERIR SEU CNPJ AQUI]</li>
              <li><strong>Sede:</strong> Bairro Cidade Nova, Teófilo Otoni — MG</li>
              <li><strong>Encarregado (DPO):</strong> Hild Duarte — <a href="mailto:privacidade@seu-dominio.com.br" className="text-blue-600 hover:underline">privacidade@seu-dominio.com.br</a></li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Dados Coletados e Base Legal</h2>
            <p>
              O tratamento de dados em nosso reino digital ocorre sob a base legal de <strong>Execução de Contrato</strong> (Art. 7º, V da LGPD). Coletamos estritamente o necessário para operar nossos serviços:
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>Nome completo e CPF/CNPJ:</strong> Para emissão de cobranças e registro financeiro.</li>
              <li><strong>E-mail e Telefone (WhatsApp):</strong> Para envio de notificações de faturas, recibos e comunicação oficial.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Compartilhamento e Subprocessadores</h2>
            <p>
              O Gateway Imperial não comercializa dados. Contudo, para o pleno funcionamento de nossos serviços, compartilhamos informações essenciais de forma segura com os seguintes aliados operacionais (operadores):
            </p>
            <ul className="list-disc pl-5 mt-2 space-y-1">
              <li><strong>Asaas:</strong> Instituição de pagamento parceira, responsável pelo processamento de transações financeiras.</li>
              <li><strong>Resend:</strong> Plataforma encarregada do disparo de e-mails transacionais.</li>
              <li><strong>Meta (WhatsApp):</strong> Para o envio automatizado de notificações via aplicativo de mensagens.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Proteção e Segurança</h2>
            <p>
              Seus dados estão protegidos nos cofres de nossos servidores. Utilizamos criptografia de ponta a ponta (HTTPS) na transmissão de informações e algoritmos de hash irreversíveis para senhas e credenciais de acesso, mitigando riscos de interceptação.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">5. Retenção e Descarte de Dados</h2>
            <p>
              Os dados pessoais serão mantidos durante a vigência da nossa relação comercial. Após o encerramento, as informações financeiras e cadastrais básicas serão retidas por até <strong>5 (cinco) anos</strong>, exclusivamente para cumprimento de obrigações legais e fiscais (Art. 16, II da LGPD), findo os quais serão eliminados definitivamente.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">6. Seus Direitos Soberanos</h2>
            <p>
              Em conformidade com o Art. 18 da LGPD, você possui controle absoluto sobre suas informações. É de seu direito solicitar acesso, correção, anonimização, portabilidade ou a eliminação antecipada dos seus dados (ressalvadas as obrigações legais).
            </p>
            <p className="mt-2 p-3 bg-blue-50 border border-blue-100 rounded text-blue-900">
              Para exercer seus direitos, envie uma requisição formal para <strong>privacidade@seu-dominio.com.br</strong> com o assunto <strong>"Direitos LGPD"</strong>. Nossa corte administrativa responderá à sua solicitação no prazo máximo de <strong>15 dias úteis</strong>.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">7. Uso e Revogação de Cookies</h2>
            <p>
              Aplicamos cookies essenciais para a segurança da sua sessão. Cookies analíticos só operam com sua permissão. Você pode <strong>revogar seu consentimento a qualquer momento</strong> acessando a opção "Gerenciar Cookies", localizada no rodapé do sistema.
            </p>
          </section>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              Decreto promulgado e atualizado em: 22 de Julho de 2026.
            </p>
            <div className="mt-4">
              <a href="/login" className="text-blue-600 hover:text-blue-800 font-medium transition-colors">
                &larr; Retornar aos portões do sistema
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
