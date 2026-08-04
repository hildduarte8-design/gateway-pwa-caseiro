import { useState, useEffect, useRef } from 'react'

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
      // ✅ AQUI ESTÁ A CORREÇÃO CRÍTICA DO RELATÓRIO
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
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg max-w-md w-full p-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          Reenviar Link de Acesso
        </h2>

        {carregando && (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        )}

        {erro && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-3 mb-4">
            <p className="text-sm text-red-700 dark:text-red-400">{erro}</p>
          </div>
        )}

        {novoToken && !carregando && (
          <>
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3 mb-4">
              <p className="text-sm text-green-700 dark:text-green-400">
                ✓ Link gerado com sucesso! Válido por 24 horas.
              </p>
            </div>

            <div className="bg-gray-50 dark:bg-slate-700 rounded-lg p-3 mb-4 break-all">
              <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">Link de acesso:</p>
              <p className="text-sm font-mono text-gray-900 dark:text-white">
                {gerarLink()}
              </p>
            </div>

            <div className="flex gap-2 mb-4">
              {/* ✅ type="button" adicionado */}
              <button
                type="button"
                onClick={copiarLink}
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors text-sm"
              >
                {copiado ? '✓ Copiado' : '📋 Copiar Link'}
              </button>
              {/* ✅ type="button" adicionado */}
              <button
                type="button"
                onClick={abrirWhatsApp}
                className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors text-sm"
              >
                💬 WhatsApp
              </button>
            </div>
          </>
        )}

        {/* ✅ type="button" adicionado */}
        <button
          type="button"
          onClick={() => {
            onReenviar()  // Atualiza lista
            onFechar()    // Depois fecha modal
          }}
          disabled={carregando}
          className="w-full px-4 py-2 bg-gray-200 dark:bg-slate-700 text-gray-900 dark:text-white rounded-lg font-medium hover:bg-gray-300 dark:hover:bg-slate-600 transition-colors disabled:opacity-50"
        >
          Fechar
        </button>
      </div>
    </div>
  )
}
