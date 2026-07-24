import { useState, useRef, useEffect } from 'react'
import BotaoCobrancaWhatsApp from './BotaoCobrancaWhatsApp'
import ModalReativarAssinatura from './ModalReativarAssinatura'
import ModalReenviarAcesso from './ModalReenviarAcesso'

interface MenuAcoesClienteProps {
  clienteId: number
  clienteNome: string
  telefone: string
  token: string
  notificando: boolean
  subscription?: string | null // 'ativa' ou 'inativa'
  diaVencimento?: number | null
  valorMensalidade?: number | string | null
  statusCliente?: string | null // 'aguardando_primeira_senha' ou 'ativo'
  onNotificar: () => void
  onEditar: () => void
  onRemover: () => void
  onReativarAssinatura: () => void
  onReenviarAcesso?: () => void // Callback pra recarregar lista após reenvio
  
}

export default function MenuAcoesCliente({
  clienteId,
  clienteNome,
  telefone,
  token,
  notificando,
  subscription,
  diaVencimento,
  valorMensalidade,
  statusCliente,
  onNotificar,
  onEditar,
  onRemover,
  onReativarAssinatura,
  onReenviarAcesso,
}: MenuAcoesClienteProps) {
  const [aberto, setAberto] = useState(false)
  const [modalReativarAberto, setModalReativarAberto] = useState(false)
  const [modalReenviarAberto, setModalReenviarAberto] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Verifica se assinatura está inativa
  const assinaturaInativa = (() => {
    try {
      const parsed = typeof subscription === 'string' ? JSON.parse(subscription) : subscription
      return parsed === 'inativa' || parsed?.subscription === 'inativa'
    } catch {
      return subscription === 'inativa'
    }
  })()

  // Verifica se cliente ainda está aguardando primeira senha
  const aguardandoPrimeiraSenha = statusCliente === 'aguardando_primeira_senha'

  useEffect(() => {
    function fecharAoClicarFora(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setAberto(false)
      }
    }
    if (aberto) {
      document.addEventListener('mousedown', fecharAoClicarFora)
    }
    return () => document.removeEventListener('mousedown', fecharAoClicarFora)
  }, [aberto])

  const handleReativarClick = () => {
    setAberto(false)
    setModalReativarAberto(true)
  }

  const handleReenviarClick = () => {
    setAberto(false)
    setModalReenviarAberto(true)
  }

  const handleModalReativar = () => {
    onReativarAssinatura()
  }

  const handleModalReenviar = () => {
    onReenviarAcesso?.()
  }

  return (
    <>
      <div className="relative" ref={menuRef}>
        <button
          onClick={() => setAberto(!aberto)}
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-gray-50 dark:bg-slate-800 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors text-lg font-bold"
          aria-label="Mais ações"
        >
          ⋮
        </button>

        {aberto && (
          <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-lg shadow-lg z-20 py-1 flex flex-col">
            <button
              onClick={() => { onNotificar(); setAberto(false) }}
              disabled={notificando}
              className="text-left px-4 py-2 text-sm text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
            >
              {notificando ? 'Enviando...' : '🔔 Notificar'}
            </button>

            {telefone && (
              <div className="px-2 py-1" onClick={() => setAberto(false)}>
                <BotaoCobrancaWhatsApp
                  cobrancaId={clienteId}
                  clienteNome={clienteNome}
                  token={token}
                />
              </div>
            )}

            {aguardandoPrimeiraSenha && (
              <button
                onClick={handleReenviarClick}
                className="text-left px-4 py-2 text-sm text-amber-700 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-slate-700 transition-colors font-medium border-t border-gray-100 dark:border-slate-700"
              >
                🔗 Reenviar Acesso
              </button>
            )}

            {assinaturaInativa && (
              <button
                onClick={handleReativarClick}
                className="text-left px-4 py-2 text-sm text-green-700 dark:text-green-400 hover:bg-green-50 dark:hover:bg-slate-700 transition-colors font-medium border-t border-gray-100 dark:border-slate-700"
              >
                🔄 Reativar Cobrança
              </button>
            )}

            <button
              onClick={() => { onEditar(); setAberto(false) }}
              className="text-left px-4 py-2 text-sm text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors"
            >
              ✏️ Editar
            </button>

            <button
              onClick={() => { onRemover(); setAberto(false) }}
              className="text-left px-4 py-2 text-sm text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-slate-700 transition-colors"
            >
              🗑️ Remover
            </button>
          </div>
        )}
      </div>

      {/* Modal de Reativação */}
      {modalReativarAberto && (
        <ModalReativarAssinatura
          clienteId={clienteId}
          clienteNome={clienteNome}
          diaAtual={diaVencimento || 28}
          valorAtual={valorMensalidade}
          token={token}
          onReativar={handleModalReativar}
          onFechar={() => setModalReativarAberto(false)}
          loading={false}
        />
      )}

      {/* Modal de Reenvio de Acesso */}
      {modalReenviarAberto && (
        <ModalReenviarAcesso
          clienteId={clienteId}
          clienteNome={clienteNome}
          token={token}
          onReenviar={handleModalReenviar}
          onFechar={() => setModalReenviarAberto(false)}
        />
      )}
    </>
  )
}
