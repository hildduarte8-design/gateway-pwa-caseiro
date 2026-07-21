import { Usuario } from '../types/cobranca'

const WHATSAPP_SUPORTE = import.meta.env.VITE_WHATSAPP_SUPORTE || '5511999999999'

interface ClientePaginaSuporteProps {
  usuario: Usuario
}

export default function ClientePaginaSuporte({ usuario }: ClientePaginaSuporteProps) {
  const handleAbrirSuporte = () => {
    const mensagem = encodeURIComponent(
      `Olá! Sou ${usuario.nome} e preciso de ajuda com minha conta.`
    )
    window.open(`https://wa.me/${WHATSAPP_SUPORTE}?text=${mensagem}`, '_blank')
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-8 shadow-sm border border-gray-100 dark:border-slate-800 text-center max-w-lg mx-auto transition-colors">
      <div className="text-6xl mb-4">🎧</div>
      
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-4 transition-colors">
        Precisa de Ajuda?
      </h2>
      
      <p className="text-gray-600 dark:text-gray-400 mb-8 transition-colors">
        Nossa equipe está pronta para te atender. Clique no botão abaixo para falar diretamente com o suporte financeiro via WhatsApp.
      </p>
      
      <button
        onClick={handleAbrirSuporte}
        className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-2 transition shadow-md"
      >
        <span className="text-xl">📱</span> Chamar no WhatsApp
      </button>
    </div>
  )
}
