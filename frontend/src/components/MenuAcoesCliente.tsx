/**
 * ============================================
 * COMPONENTE: MenuAcoesCliente
 * ============================================
 * Menu de 3 pontinhos (kebab) com as ações secundárias
 * do cliente: Notificar, WhatsApp, Editar, Remover.
 * Fecha automaticamente ao clicar fora dele.
 */
import { useState, useRef, useEffect } from 'react'
import BotaoCobrancaWhatsApp from './BotaoCobrancaWhatsApp'

interface MenuAcoesClienteProps {
  clienteId: number
  clienteNome: string
  telefone: string
  token: string
  notificando: boolean
  onNotificar: () => void
  onEditar: () => void
  onRemover: () => void
}

export default function MenuAcoesCliente({
  clienteId,
  clienteNome,
  telefone,
  token,
  notificando,
  onNotificar,
  onEditar,
  onRemover,
}: MenuAcoesClienteProps) {
  const [aberto, setAberto] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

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

  return (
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
            className="text-left px-4 py-2 text-sm text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors"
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
  )
}