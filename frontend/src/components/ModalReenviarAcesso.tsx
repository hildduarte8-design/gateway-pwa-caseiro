import { useState, useEffect, useRef } from 'react'
import {
  Loader2,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  X,
} from 'lucide-react'

interface ModalReenviarAcessoProps {
  clienteId: number
  clienteNome: string
  token: string
  onReenviar: () => void
  onFechar: () => void
}

export default function ModalReenviarAcesso({
  clienteId,
  clienteNome,
  token,
  onReenviar,
  onFechar,
}: ModalReenviarAcessoProps) {
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [novoToken, setNovoToken] = useState<string | null>(null)
  const [copiado, setCopiado] = useState(false)
  const jaRequisitouRef = useRef(false)

  useEffect(() => {
    // 🔧 Só faz a requisição UMA VEZ, mesmo se o componente remountar
    if (!jaRequisitouRef.current) {
      jaRequisitouRef.current = true
      reenviarToken()
    }
  }, [])

  const reenviarToken = async () => {
    setCarregando(true)
    setErro(null)

    try {
      const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'
      const resposta = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}/reenviar-acesso`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })

      const dados = await resposta.json()

      if (!resposta.ok) {
        setErro(dados.message || 'Erro ao reenviar acesso.')
        return
      }

      setNovoToken(dados.data.tokenAcesso)
    } catch (err) {
      console.error('[ModalReenviarAcesso]', err)
      setErro('Erro ao conectar com o servidor.')
    } finally {
      setCarregando(false)
    }
  }

  const gerarLink = () => {
    if (!novoToken) return ''
    const baseUrl = window.location.origin
    return `${baseUrl}/primeiro-acesso?token=${novoToken}`
  }

  const copiarLink = () => {
    const link = gerarLink()
    navigator.clipboard.writeText(link)
      .then(() => {
        setCopiado(true)
        setTimeout(() => setCopiado(false), 2000)
      })
      .catch((err) => {
        console.error('Ocorreu um erro ao tentar copiar o link:', err)
        alert('Não foi possível copiar o link automaticamente. Por favor, copie e cole o texto manualmente.')
      })
  }

  const abrirWhatsApp = () => {
    const link = gerarLink()
    const mensagem = encodeURIComponent(
      `Olá ${clienteNome}! Seu link de primeiro acesso foi reenviado:\n\n${link}\n\nClique no link para criar sua senha e acessar o sistema.`
    )
    window.open(`https://wa.me/?text=${mensagem}`, '_blank')
  }

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100 dark:border-slate-800 transition-all">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            Reenviar Link de Acesso
          </h2>
          <button
            type="button"
            onClick={onFechar}
            className="p-1 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all cursor-pointer"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {carregando && (
          <div className="flex justify-center items-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-600 dark:text-indigo-400" />
          </div>
        )}

        {erro && (
          <div className="bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/50 rounded-xl p-3.5 mb-4 flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
            <p className="text-xs sm:text-sm font-medium text-rose-700 dark:text-rose-400">{erro}</p>
          </div>
        )}

        {novoToken && !carregando && (
          <>
            <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 rounded-xl p-3.5 mb-4 flex items-center gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <p className="text-xs sm:text-sm font-medium text-emerald-700 dark:text-emerald-400">
                Link gerado com sucesso! Válido por 24 horas.
              </p>
            </div>

            <div className="bg-gray-50 dark:bg-slate-800/80 border border-gray-200/80 dark:border-slate-700/80 rounded-xl p-3 mb-4 break-all">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Link de acesso:</p>
              <p className="text-xs sm:text-sm font-mono text-gray-900 dark:text-white select-all">
                {gerarLink()}
              </p>
            </div>

            <div className="flex gap-2 mb-4">
              <button
                type="button"
                onClick={copiarLink}
                className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl font-bold transition-all text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm shadow-indigo-600/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {copiado ? (
                  <>
                    <Check className="w-4 h-4 shrink-0" />
                    <span>Copiado!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 shrink-0" />
                    <span>Copiar Link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={abrirWhatsApp}
                className="flex-1 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white rounded-xl font-bold transition-all text-xs sm:text-sm flex items-center justify-center gap-2 shadow-sm shadow-emerald-600/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>WhatsApp</span>
              </button>
            </div>
          </>
        )}

        <button
          type="button"
          onClick={() => {
            onReenviar()
            onFechar()
          }}
          disabled={carregando}
          className="w-full px-4 py-2.5 bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 rounded-xl font-bold hover:bg-gray-200 dark:hover:bg-slate-700 transition-all active:scale-95 disabled:opacity-50 cursor-pointer text-xs sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
        >
          Fechar
        </button>
      </div>
    </div>
  )
}
