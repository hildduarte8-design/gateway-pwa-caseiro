interface ConviteWhatsAppModalProps {
  nome: string
  telefone: string
  email: string
  senha: string
  matricula: string
  onClose: () => void
}

const LOGIN_URL = 'https://gateway-pwa-caseiro.vercel.app/'

function montarLinkWhatsApp(telefone: string, mensagem: string) {
  const digitos = telefone.replace(/\D/g, '')
  const comDDI = digitos.startsWith('55') && digitos.length >= 12 ? digitos : `55${digitos}`
  return `https://wa.me/${comDDI}?text=${encodeURIComponent(mensagem)}`
}

export default function ConviteWhatsAppModal({ nome, telefone, email, senha, matricula, onClose }: ConviteWhatsAppModalProps) {
  const mensagem = `Olá ${nome}!
Sua conta no Gateway Imperial foi criada.

Matrícula: \`${matricula}\`
Email: \`${email}\`
Senha temporária: \`${senha}\`

Acesse aqui: ${LOGIN_URL}

Ao entrar pela primeira vez, o sistema vai pedir pra você criar uma senha definitiva.

Dica: abra o link pelo celular e toque em "Adicionar à tela inicial" pra instalar como app, e permita as notificações quando o navegador perguntar.`
  const temTelefone = telefone && telefone.replace(/\D/g, '').length >= 10
  const linkWhatsApp = montarLinkWhatsApp(telefone, mensagem)

  const handleAbrirWhatsApp = () => {
    window.open(linkWhatsApp, '_blank')
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center px-4">
      <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-sm w-full p-6 space-y-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white">Conta criada! 🎉</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Envie as instruções de acesso para {nome} pelo WhatsApp.
        </p>

        {!temTelefone && (
          <p className="text-xs text-amber-600 dark:text-amber-400">
            Este cliente não tem um telefone válido cadastrado — o link abrirá o WhatsApp sem número selecionado.
          </p>
        )}

        <div className="flex gap-3 justify-end pt-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
          >
            Fechar
          </button>
          <button
            onClick={handleAbrirWhatsApp}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-green-600 text-white hover:bg-green-700 transition-all"
          >
            Enviar no WhatsApp
          </button>
        </div>
      </div>
    </div>
  )
}
