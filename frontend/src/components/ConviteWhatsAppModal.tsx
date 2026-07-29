import { useState } from 'react'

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

export default function ConviteWhatsAppModal({ nome, telefone, matricula, tokenAcesso, onClose }: ConviteWhatsAppModalProps) {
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
    <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center px-4">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-sm w-full p-6 space-y-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Conta criada! 🎉</h2>
        
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Envie o link de acesso para {nome} pelo WhatsApp.
        </p>

        {!temTelefone && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Este cliente não tem um telefone válido cadastrado — o link abrirá o WhatsApp sem número selecionado.
          </p>
        )}

        {/* ============ TELINHA DO LINK ============ */}
        <div className="bg-gray-100 dark:bg-slate-800 border-2 border-gray-300 dark:border-slate-700 rounded-lg p-3">
          <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">Link de Acesso:</p>
          <div className="bg-white dark:bg-slate-900 rounded px-3 py-2 overflow-auto max-h-20">
            <code className="text-xs text-gray-700 dark:text-gray-300 break-all font-mono">
              {linkAcesso}
            </code>
          </div>
        </div>

        {/* ============ BOTÕES (Ordem: WhatsApp | Copiar | Fechar) ============ */}
        <div className="flex gap-2 justify-end pt-2">
          {/* Botão WhatsApp */}
          <button
            onClick={handleAbrirWhatsApp}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 transition-all"
          >
            📱 WhatsApp
          </button>

          {/* Botão Copiar Link */}
          <button
            onClick={handleCopiarLink}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              copiado
                ? 'bg-emerald-600 text-white'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            {copiado ? '✅ Copiado!' : '📋 Copiar'}
          </button>

          {/* Botão Fechar */}
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
          >
            ✕ Fechar
          </button>
        </div>
      </div>
    </div>
  )
}
