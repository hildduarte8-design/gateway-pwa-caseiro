import { useState, useEffect } from 'react';

interface ConsentData {
  essenciais: boolean;
  analytics: boolean;
  timestamp: string;
  doNotTrackRespectado?: boolean;
}

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  // ============================================================
  // VERIFICAR PREFERÊNCIA DO NAVEGADOR: Do Not Track
  // ============================================================
  const verificarDoNotTrack = (): boolean => {
    // Respeitar a preferência do navegador
    const dnt = navigator.doNotTrack || (window as any).doNotTrack;
    return dnt === '1' || dnt === 'yes' || dnt === true;
  };

  // ============================================================
  // VERIFICAR SE JÁ TEM DECISÃO SALVA
  // ============================================================
  useEffect(() => {
    const consentSalvo = localStorage.getItem('lgpd_cookie_consent');
    
    if (!consentSalvo) {
      // Aguardar animação de entrada
      setIsVisible(true);
      setTimeout(() => setIsAnimating(true), 50);
    }
  }, []);

  // ============================================================
  // SALVAR CONSENTIMENTO
  // ============================================================
  const saveConsent = (aceitouAnalytics: boolean) => {
    const doNotTrackAtivo = verificarDoNotTrack();

    const consentData: ConsentData = {
      essenciais: true, // Sempre true
      analytics: aceitouAnalytics && !doNotTrackAtivo, // Respeita Do Not Track
      timestamp: new Date().toISOString(),
      doNotTrackRespectado: doNotTrackAtivo,
    };

    localStorage.setItem('lgpd_cookie_consent', JSON.stringify(consentData));

    // Animação de saída
    setIsAnimating(false);
    setTimeout(() => {
      setIsVisible(false);
    }, 300);
  };

  if (!isVisible) return null;

  return (
    <>
      {/* ============ OVERLAY SUAVE ============ */}
      <div
        className={`fixed inset-0 bg-black transition-opacity duration-300 z-40 ${
          isAnimating ? 'opacity-30' : 'opacity-0'
        }`}
        onClick={() => saveConsent(false)}
        aria-hidden="true"
      />

      {/* ============ MODAL DE COOKIES ============ */}
      <div
        className={`fixed bottom-0 left-0 right-0 bg-white border-t-2 border-indigo-200 shadow-2xl z-50 transition-all duration-300 ${
          isAnimating ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
        }`}
        role="dialog"
        aria-labelledby="cookie-title"
        aria-describedby="cookie-description"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6">
          {/* ============ CONTEÚDO ============ */}
          <div className="flex flex-col gap-4">
            {/* Título e Descrição */}
            <div className="flex items-start gap-3">
              <span className="text-2xl mt-1" aria-hidden="true">
                🍪
              </span>
              <div className="flex-1">
                <h2
                  id="cookie-title"
                  className="text-lg font-bold text-gray-900 dark:text-white mb-2"
                >
                  Nós usamos cookies
                </h2>
                <p
                  id="cookie-description"
                  className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed"
                >
                  Utilizamos cookies <strong>essenciais</strong> para o funcionamento seguro e confiável do sistema.
                  {!verificarDoNotTrack() && (
                    <>
                      {' '}Opcionalmente, cookies <strong>analíticos</strong> nos ajudam a entender como você usa o
                      sistema e melhorar sua experiência.
                    </>
                  )}
                  {verificarDoNotTrack() && (
                    <>
                      {' '}
                      <span className="text-indigo-600 dark:text-indigo-400">
                        ✓ Detectamos sua preferência "Não Rastrear" — analytics desativado.
                      </span>
                    </>
                  )}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                  Leia nossa{' '}
                  <a
                    href="/privacidade"
                    className="text-indigo-600 dark:text-indigo-400 hover:underline font-semibold transition-colors"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Política de Privacidade
                  </a>{' '}
                  para mais detalhes.
                </p>
              </div>
            </div>

            {/* ============ BOTÕES ============ */}
            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                onClick={() => saveConsent(false)}
                className="px-5 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2 dark:focus:ring-offset-slate-900 whitespace-nowrap order-2 sm:order-1"
                aria-label="Aceitar apenas cookies essenciais"
              >
                Apenas Essenciais
              </button>

              {!verificarDoNotTrack() && (
                <button
                  onClick={() => saveConsent(true)}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 rounded-lg transition-colors duration-200 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900 whitespace-nowrap order-1 sm:order-2"
                  aria-label="Aceitar todos os cookies, incluindo analíticos"
                >
                  Aceitar Todos
                </button>
              )}

              {verificarDoNotTrack() && (
                <button
                  onClick={() => saveConsent(false)}
                  disabled
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-green-600 rounded-lg shadow-md cursor-not-allowed opacity-80 whitespace-nowrap order-1 sm:order-2"
                  aria-label="Do Not Track está ativo — analytics automaticamente recusado"
                >
                  ✓ Do Not Track Ativo
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
