export function TermosPage() {
  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white p-8 rounded-lg shadow-sm border border-gray-200">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Termos de Uso — Gateway Imperial</h1>
        
        <div className="space-y-6 text-gray-700 leading-relaxed">
          <p>
            Bem-vindo(a) aos Termos de Uso do Gateway Imperial. Estes termos regulamentam a utilização de nossa plataforma e serviços, garantindo uma relação transparente e segura entre o operador e os parceiros.
          </p>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">1. Aceitação dos Termos</h2>
            <p>
              Ao utilizar nossa plataforma, criar seu acesso e realizar operações, você declara concordar integralmente com as regras estabelecidas nestes termos.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">2. Credenciais de Acesso</h2>
            <p>
              O usuário é o único responsável pela guarda e confidencialidade de sua senha de acesso. O compartilhamento de credenciais ou o uso indevido da plataforma poderá acarretar na suspensão preventiva dos serviços.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">3. Uso Adequado do Sistema</h2>
            <p>
              Nossa ferramenta destina-se à gestão administrativa, emissão de faturas e controle de assinaturas. É estritamente proibido o uso da plataforma para fins ilícitos, fraudulentos ou que violem as leis vigentes no território nacional.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-semibold text-gray-900 mb-3">4. Modificações dos Termos</h2>
            <p>
              Estes termos poderão ser atualizados periodicamente para refletir melhorias tecnológicas ou exigências legais. Alterações significativas serão comunicadas através dos canais oficiais da plataforma.
            </p>
          </section>

          <div className="mt-8 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-500">
              Última atualização: 22 de Julho de 2026.
            </p>
            <div className="mt-4">
              <a href="/login" className="text-indigo-600 hover:text-indigo-800 font-medium transition-colors">
                &larr; Retornar à tela de login
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
