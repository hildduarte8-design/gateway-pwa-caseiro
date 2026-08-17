import { useState } from 'react'
import {
  PartyPopper,
  X,
  AlertTriangle,
  MessageCircle,
  Copy,
  Check,
} from 'lucide-react'

interface ConviteWhatsAppModalProps {
  nome: string
  telefone: string
  matricula: string
  tokenAcesso: string
  onClose: () => void
}

const BASE_URL = 'https://gateway-pwa-caseiro.vercel.app'

function montarLinkWhatsApp(telefone: string, mensagem: string) {
  const digitos = telefone.replace(/\D/g, '')
  const comDDI = digitos.startsWith('55') && digitos.length >= 12 ? digitos : `55${digitos}`
  return `https://wa.me/${comDDI}?text=${encodeURIComponent(mensagem)}`
}

export default function ConviteWhatsAppModal({
  nome,
  telefone,
  matricula,
  tokenAcesso,
  onClose,
}: ConviteWhatsAppModalProps) {
  const [copiado, setCopiado] = useState(false)

  const linkAcesso = `${BASE_URL}/primeiro-acesso?token=${tokenAcesso}`

  const mensagem = `Olá ${nome}!
Sua conta no Gateway Imperial foi criada.
Matrícula: \`${matricula}\`
Toque no link abaixo para criar sua senha de acesso:
${linkAcesso}
Dica: abra pelo celular e toque em "Adicionar à tela inicial" pra instalar como app, e permita as notificações quando o navegador perguntar.`

  const temTelefone = telefone && telefone.replace(/\D/g, '').length >= 10
  const linkWhatsApp = montarLinkWhatsApp(telefone, mensagem)

  const handleAbrirWhatsApp = () => {
    window.open(linkWhatsApp, '_blank')
    onClose()
  }

  const handleCopiarLink = async () => {
    try {
      await navigator.clipboard.writeText(linkAcesso)
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2000)
    } catch (err) {
      alert('Erro ao copiar link')
    }
  }

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4 transition-all animate-fade-in">
      <div className="bg-white/90 dark:bg-[#0b0f19]/90 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/60 dark:border-slate-800/80 max-w-sm w-full p-5 sm:p-6 space-y-4">
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800/80 pb-3">
          <h2 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <PartyPopper className="w-5 h-5 text-indigo-500 shrink-0" />
            <span>Conta Criada com Sucesso!</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">
          Envie o link de acesso para <strong className="text-gray-900 dark:text-white">{nome}</strong> via WhatsApp ou copie diretamente.
        </p>

        {!temTelefone && (
          <div className="p-3 bg-amber-50/60 dark:bg-amber-950/30 backdrop-blur-md border border-amber-200/80 dark:border-amber-900/50 rounded-xl flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-xs font-bold text-amber-800 dark:text-amber-300 leading-relaxed">
              Este cliente não possui um telefone válido cadastrado — o link abrirá o WhatsApp sem um destinatário pré-selecionado.
            </p>
          </div>
        )}

        {/* Caixinha do Link */}
        <div className="bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl p-3 space-y-1.5">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            Link de Acesso:
          </p>
          <div className="bg-white dark:bg-slate-950/80 border border-gray-200/60 dark:border-slate-800 rounded-lg p-2.5 max-h-24 overflow-auto">
            <code className="text-xs text-gray-800 dark:text-gray-200 break-all font-mono select-all">
              {linkAcesso}
            </code>
          </div>
        </div>

        {/* Botões de Ação */}
        <div className="flex flex-wrap sm:flex-nowrap gap-2 justify-end pt-2 border-t border-gray-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={handleAbrirWhatsApp}
            className="flex-1 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold bg-emerald-600 hover:bg-emerald-700 text-white transition-all active:scale-95 shadow-sm shadow-emerald-600/30 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleCopiarLink}
            className={`flex-1 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shadow-sm ${
              copiado
                ? 'bg-emerald-600 text-white shadow-emerald-600/30'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/30'
            }`}
          >
            {copiado ? (
              <>
                <Check className="w-4 h-4 shrink-0" />
                <span>Copiado!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 shrink-0" />
                <span>Copiar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold text-gray-700 dark:text-gray-300 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  )
}
