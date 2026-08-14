import { useState, useRef, useEffect } from 'react'
import {
  MoreVertical,
  Receipt,
  Megaphone,
  Pencil,
  Link,
  RotateCcw,
  Trash2,
  Loader2,
} from 'lucide-react'

interface MenuAcoesClienteProps {
  clienteId: number
  clienteNome: string
  token: string
  statusCliente?: string | null
  notificando: boolean
  subscription?: string
  onNotificar: () => void
  onEditar: () => void
  onRemover: () => void
  onReativarAssinatura: () => void
  onReenviarAcesso: () => void
  onVerHistorico?: () => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function MenuAcoesCliente({
  clienteId,
  clienteNome,
  token,
  statusCliente,
  notificando,
  subscription,
  onNotificar,
  onEditar,
  onRemover,
  onReativarAssinatura,
  onReenviarAcesso,
  onVerHistorico,
}: MenuAcoesClienteProps) {
  const [menuAberto, setMenuAberto] = useState(false)
  const [abrirPraCima, setAbrirPraCima] = useState(false)
  const botaoRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // Detectar posição na tela e abrir menu para cima se estiver perto do rodapé
  useEffect(() => {
    if (!menuAberto || !botaoRef.current) return

    requestAnimationFrame(() => {
      if (!botaoRef.current || !menuRef.current) return

      const botaoRect = botaoRef.current.getBoundingClientRect()
      const menuAltura = menuRef.current.offsetHeight
      const espacoAoFundo = window.innerHeight - botaoRect.bottom
      const espacoNecessario = menuAltura + 20

      const deveAbrirPraCima = espacoAoFundo < espacoNecessario
      setAbrirPraCima(deveAbrirPraCima)
    })
  }, [menuAberto])

  // Fechar menu ao clicar fora
  useEffect(() => {
    if (!menuAberto) return

    const handleClickFora = (e: MouseEvent) => {
      if (
        botaoRef.current &&
        menuRef.current &&
        !botaoRef.current.contains(e.target as Node) &&
        !menuRef.current.contains(e.target as Node)
      ) {
        setMenuAberto(false)
      }
    }

    document.addEventListener('click', handleClickFora, true)
    return () => document.removeEventListener('click', handleClickFora, true)
  }, [menuAberto])

  // Reativar cliente via API
  const reativarCliente = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const confirmado = window.confirm(`Tem certeza que deseja reativar "${clienteNome}"?`)
    if (!confirmado) return
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}/reativar`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error('Erro ao reativar')
      await response.json()
      setMenuAberto(false)
      onReativarAssinatura()
    } catch (err: any) {
      alert(err.message || 'Erro ao reativar cliente.')
    }
  }

  const abrirModalReenviarAcesso = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setMenuAberto(false)
    onReenviarAcesso()
  }

  const ativarModoEdicao = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setMenuAberto(false)
    onEditar()
  }

  const removerClienteConfirmado = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setMenuAberto(false)
    onRemover()
  }

  const abrirHistorico = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setMenuAberto(false)
    if (onVerHistorico) onVerHistorico()
  }

  return (
    <div className="relative inline-block text-left">
      {/* Botão Gatilho (Trigger) */}
      <button
        type="button"
        ref={botaoRef}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setMenuAberto(!menuAberto)
        }}
        className="p-2 rounded-xl text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100/80 dark:hover:bg-slate-800/80 transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 flex items-center justify-center"
        title="Ações do cliente"
      >
        <MoreVertical className="w-5 h-5" />
      </button>

      {/* Menu Dropdown Modal com Glassmorphism */}
      {menuAberto && (
        <div
          ref={menuRef}
          className={`absolute right-0 w-52 sm:w-56 bg-white/95 dark:bg-[#0b0f19]/95 backdrop-blur-md border border-gray-200/80 dark:border-slate-800 rounded-2xl shadow-xl z-50 overflow-hidden transition-all ${
            abrirPraCima ? 'bottom-full mb-2' : 'top-full mt-2'
          }`}
        >
          <div className="p-1.5 space-y-1">
            {/* HISTÓRICO DE COBRANÇAS */}
            {onVerHistorico && (
              <button
                type="button"
                onClick={abrirHistorico}
                className="w-full text-left px-3 py-2 text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100/80 dark:hover:bg-slate-800/80 rounded-xl transition-all active:scale-95 cursor-pointer flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Receipt className="w-4 h-4 text-indigo-500 shrink-0" />
                Histórico de cobranças
              </button>
            )}

            {/* NOTIFICAR */}
            {statusCliente === 'ativo' && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  setMenuAberto(false)
                  onNotificar()
                }}
                disabled={notificando}
                className="w-full text-left px-3 py-2 text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100/80 dark:hover:bg-slate-800/80 rounded-xl transition-all active:scale-95 disabled:opacity-50 cursor-pointer flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {notificando ? (
                  <Loader2 className="w-4 h-4 text-indigo-500 animate-spin shrink-0" />
                ) : (
                  <Megaphone className="w-4 h-4 text-indigo-500 shrink-0" />
                )}
                {notificando ? 'Enviando...' : 'Notificar cliente'}
              </button>
            )}

            {/* EDITAR */}
            <button
              type="button"
              onClick={ativarModoEdicao}
              className="w-full text-left px-3 py-2 text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-100/80 dark:hover:bg-slate-800/80 rounded-xl transition-all active:scale-95 cursor-pointer flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Pencil className="w-4 h-4 text-amber-500 shrink-0" />
              Editar cliente
            </button>

            {/* REENVIAR ACESSO */}
            {statusCliente !== 'ativo' && (
              <button
                type="button"
                onClick={abrirModalReenviarAcesso}
                className="w-full text-left px-3 py-2 text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50/80 dark:hover:bg-blue-950/50 rounded-xl transition-all active:scale-95 cursor-pointer flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <Link className="w-4 h-4 shrink-0" />
                Reenviar acesso
              </button>
            )}

            {/* REATIVAR ASSINATURA */}
            {subscription === 'inativa' && (
              <button
                type="button"
                onClick={reativarCliente}
                className="w-full text-left px-3 py-2 text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50/80 dark:hover:bg-emerald-950/50 rounded-xl transition-all active:scale-95 cursor-pointer flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                Reativar assinatura
              </button>
            )}

            {/* REMOVER */}
            <button
              type="button"
              onClick={removerClienteConfirmado}
              className="w-full text-left px-3 py-2 text-xs sm:text-sm font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50/80 dark:hover:bg-rose-950/50 rounded-xl transition-all active:scale-95 cursor-pointer flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              Remover cliente
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
