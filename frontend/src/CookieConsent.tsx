import { useState, useEffect } from 'react';

export function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  // Assim que a tela carrega, o React roda essa função para checar a memória
  useEffect(() => {
    const hasAccepted = localStorage.getItem('lgpd_cookie_consent');
    if (!hasAccepted) {
      setIsVisible(true);
    }
  }, []);

  // Quando o usuário clica no botão, salvamos 'true' na memória e escondemos o banner
  const handleAccept = () => {
    localStorage.setItem('lgpd_cookie_consent', 'true');
    setIsVisible(false);
  };

  // Se não estiver visível (já aceitou), não renderiza nada na tela
  if (!isVisible) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-2xl z-50">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-sm text-gray-600 text-center sm:text-left">
          <p>
            Usamos cookies e tecnologias semelhantes para melhorar a sua experiência em nossos serviços, 
            personalizar publicidade e recomendar conteúdo de seu interesse. Ao utilizar nossos serviços, 
            você concorda com tal monitoramento.
          </p>
        </div>
        <button
          onClick={handleAccept}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md font-semibold transition-colors whitespace-nowrap shadow-md"
        >
          Entendi e Aceito
        </button>
      </div>
    </div>
  );
}