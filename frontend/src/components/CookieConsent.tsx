import { useState, useEffect } from 'react';

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  // Assim que a tela carrega, checamos se já existe uma decisão salva
  useEffect(() => {
    const consent = localStorage.getItem('lgpd_cookie_consent');
    if (!consent) {
      setIsVisible(true);
    }
  }, []);

  // Quando o usuário clica em um dos botões, salvamos a decisão estruturada
  const saveConsent = (aceitouAnalytics: boolean) => {
    const consentData = {
      essenciais: true, // Sempre true, pois o sistema precisa deles
      analytics: aceitouAnalytics,
      timestamp: new Date().toISOString()
    };
    
    // Salva a decisão em formato JSON
    localStorage.setItem('lgpd_cookie_consent', JSON.stringify(consentData));
    setIsVisible(false);
  };

  // Se não estiver visível (já aceitou), não renderiza nada na tela
  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-2xl z-50">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        
        <div className="text-sm text-gray-600 text-center sm:text-left">
          <p>
            Nós utilizamos cookies essenciais para o funcionamento seguro do sistema 
            e cookies analíticos para entender como melhorar sua experiência. Para mais detalhes, consulte nossa{' '}
            <a href="/privacidade" className="text-blue-600 hover:text-blue-800 underline transition-colors">
              Política de Privacidade
            </a>.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <button
            onClick={() => saveConsent(false)}
            className="px-6 py-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors whitespace-nowrap"
          >
            Apenas Essenciais
          </button>
          <button
            onClick={() => saveConsent(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-semibold transition-colors whitespace-nowrap shadow-md"
          >
            Aceitar Todos
          </button>
        </div>

      </div>
    </div>
  );
}
