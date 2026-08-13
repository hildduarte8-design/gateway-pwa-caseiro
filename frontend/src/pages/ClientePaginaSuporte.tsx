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
    <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md rounded-2xl p-6 sm:p-10 border border-gray-200/60 dark:border-slate-800/80 shadow-xs text-center max-w-lg mx-auto transition-all">
      <div className="text-5xl sm:text-6xl mb-4 leading-none">🎧</div>

      <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-3 transition-colors">
        Precisa de Ajuda?
      </h2>

      <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mb-8 leading-relaxed transition-colors">
        Nossa equipe está pronta para te atender. Clique no botão abaixo para falar diretamente com o suporte financeiro via WhatsApp.
      </p>

      <button
        type="button"
        onClick={handleAbrirSuporte}
        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm shadow-emerald-600/30 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
      >
        <span className="text-lg leading-none">💬</span> Chamar no WhatsApp
      </button>
    </div>
  )
}
