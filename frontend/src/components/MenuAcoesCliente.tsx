import { useState, useRef, useEffect } from 'react'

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
}: MenuAcoesClienteProps) {
  const [menuAberto, setMenuAberto] = useState(false)
  const [abrirPraCima, setAbrirPraCima] = useState(false)
  const botaoRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  // 🔧 QUICK WIN: Detectar posição na tela e abrir menu pra cima se necessário
  useEffect(() => {
    if (!menuAberto || !botaoRef.current) return

    requestAnimationFrame(() => {
      if (!botaoRef.current || !menuRef.current) return

      const botaoRect = botaoRef.current.getBoundingClientRect()
      const menuAltura = menuRef.current.offsetHeight
      const espaceAoFundo = window.innerHeight - botaoRect.bottom
      const espacoNecessario = menuAltura + 20 

      const deveAbrirPraCima = espaceAoFundo < espacoNecessario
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

  // Funções de clique com bloqueio de propagação para não bugar a tela
  const reativarCliente = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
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
    e.preventDefault();
    e.stopPropagation();
    setMenuAberto(false);
    onReenviarAcesso();
  }

  const ativarModoEdicao = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuAberto(false);
    onEditar();
  }

  const removerClienteConfirmado = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setMenuAberto(false);
    onRemover();
  }

  return (
    <div className="relative">
      <button
        type="button"
        ref={botaoRef}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setMenuAberto(!menuAberto);
        }}
        className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 text-xl transition-colors"
        title="Ações do cliente"
      >
        ⋮
      </button>

      {menuAberto && (
        <div
          ref={menuRef}
          className={`absolute right-0 mt-1 w-56 bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg shadow-lg z-50 overflow-hidden ${
            abrirPraCima ? 'bottom-full mb-1' : 'top-full mt-1'
          }`}
        >
          <div className="p-2 space-y-1">
            {/* ============ NOTIFICAR ============ */}
            {statusCliente === 'ativo' && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMenuAberto(false);
                  onNotificar();
                }}
                disabled={notificando}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors disabled:opacity-50 text-gray-700 dark:text-gray-300"
              >
                {notificando ? '⏳ Enviando...' : '📢 Notificar cliente'}
              </button>
            )}

            {/* ============ EDITAR ============ */}
            <button
              type="button"
              onClick={ativarModoEdicao}
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-slate-700 rounded transition-colors text-gray-700 dark:text-gray-300"
            >
              ✏️ Editar cliente
            </button>

           {/* ============ REENVIAR ACESSO ============ */}
            {/* 🐛 CORRIGIDO: Se não for ativo (null ou pendente), ele mostra */}
            {statusCliente !== 'ativo' && (
              <button
                type="button"
                onClick={abrirModalReenviarAcesso}
                className="w-full text-left px-3 py-2 text-sm hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors text-blue-600 dark:text-blue-400"
              >
                🔗 Reenviar acesso
              </button>
            )}

            {/* ============ REATIVAR ASSINATURA ============ */}
            {subscription === 'inativa' && (
              <button
                type="button"
                onClick={reativarCliente}
                className="w-full text-left px-3 py-2 text-sm hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded transition-colors text-emerald-600 dark:text-emerald-400"
              >
                ♻️ Reativar assinatura
              </button>
            )}

            {/* ============ REMOVER ============ */}
            <button
              type="button"
              onClick={removerClienteConfirmado}
              className="w-full text-left px-3 py-2 text-sm hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors text-red-600 dark:text-red-400"
            >
              🗑️ Remover cliente
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
