import { useState, useEffect } from 'react'
import { Search, User, CreditCard, ShieldCheck, Package, ArrowRight, X } from 'lucide-react'
import { cacheService } from '../services/cache'

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  usuarioRole?: string
  onNavegarTab?: (tab: string) => void
  onSelecionarCliente?: (cliente: any) => void
}

const CARGOS_PERMITIDOS = ['admin', 'gestor', 'financeiro', 'suporte', 'atendente', 'vendedor']

export function CommandPalette({
  isOpen,
  onClose,
  usuarioRole,
  onNavegarTab,
  onSelecionarCliente,
}: CommandPaletteProps) {
  const [busca, setBusca] = useState('')

  const eFuncionario = usuarioRole ? CARGOS_PERMITIDOS.includes(usuarioRole.toLowerCase()) : false

  // Listener global de teclado
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!eFuncionario) return

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (isOpen) onClose()
        else setBusca('')
      }
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose, eFuncionario])

  if (!isOpen || !eFuncionario) return null

  // Tenta buscar clientes salvos no cache em memória
  const clientesCache = cacheService.get<any[]>('admin_clientes_dados') || []

  // Atalhos de navegação do sistema
  const atalhosNavegacao = [
    { id: 'clientes', nome: 'Ir para Clientes', icone: User, acao: () => onNavegarTab?.('clientes') },
    { id: 'financeiro', nome: 'Ir para Financeiro', icone: CreditCard, acao: () => onNavegarTab?.('financeiro') },
    { id: 'servicos', nome: 'Ir para Planos e Serviços', icone: Package, acao: () => onNavegarTab?.('servicos') },
    { id: 'auditoria', nome: 'Ir para Logs de Auditoria', icone: ShieldCheck, acao: () => onNavegarTab?.('auditoria') },
  ]

  // Filtra clientes pelo termo buscado
  const clientesFiltrados = busca.trim()
    ? clientesCache.filter(
        (c) =>
          c.nome?.toLowerCase().includes(busca.toLowerCase()) ||
          c.email?.toLowerCase().includes(busca.toLowerCase()) ||
          c.telefone?.includes(busca)
      ).slice(0, 5)
    : []

  // Filtra comandos/atalhos
  const atalhosFiltrados = busca.trim()
    ? atalhosNavegacao.filter((a) => a.nome.toLowerCase().includes(busca.toLowerCase()))
    : atalhosNavegacao

  const handleExecutarAtalho = (acao: () => void) => {
    acao()
    onClose()
  }

  const handleExecutarCliente = (cliente: any) => {
    if (onSelecionarCliente) {
      onSelecionarCliente(cliente)
    } else if (onNavegarTab) {
      onNavegarTab('clientes')
    }
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[9999] bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4 transition-all"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0b0f19] border border-gray-200/80 dark:border-slate-800 w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Campo de Entrada de Busca */}
        <div className="flex items-center px-4 py-3.5 border-b border-gray-100 dark:border-slate-800/80 gap-3">
          <Search className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          <input
            type="text"
            autoFocus
            placeholder="Digite para buscar clientes, abas ou ações..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full bg-transparent text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none"
          />
          {busca && (
            <button
              type="button"
              onClick={() => setBusca('')}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-extrabold text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-md">
            ESC
          </kbd>
        </div>

        {/* Lista de Resultados */}
        <div className="max-h-80 overflow-y-auto p-2 space-y-3">
          {/* Seção: Clientes */}
          {clientesFiltrados.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Clientes
              </p>
              <div className="space-y-1 mt-1">
                {clientesFiltrados.map((cli) => (
                  <button
                    key={cli.id}
                    type="button"
                    onClick={() => handleExecutarCliente(cli)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-indigo-50/70 dark:hover:bg-slate-800/60 group transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-extrabold flex items-center justify-center text-xs shrink-0">
                        {cli.nome?.charAt(0).toUpperCase() || 'C'}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                          {cli.nome}
                        </p>
                        <p className="text-[11px] text-gray-400 font-medium">
                          {cli.telefone} {cli.email ? `• ${cli.email}` : ''}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Seção: Atalhos */}
          {atalhosFiltrados.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Navegação
              </p>
              <div className="space-y-1 mt-1">
                {atalhosFiltrados.map((atalho) => {
                  const Icone = atalho.icone
                  return (
                    <button
                      key={atalho.id}
                      type="button"
                      onClick={() => handleExecutarAtalho(atalho.acao)}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-gray-100/80 dark:hover:bg-slate-800/60 group transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3">
                        <Icone className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0" />
                        <span className="text-xs font-bold text-gray-700 dark:text-gray-200 group-hover:text-gray-900 dark:group-hover:text-white">
                          {atalho.nome}
                        </span>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-600 dark:group-hover:text-gray-300 opacity-0 group-hover:opacity-100 transition-all shrink-0" />
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Sem resultados */}
          {busca.trim() && clientesFiltrados.length === 0 && atalhosFiltrados.length === 0 && (
            <div className="p-8 text-center text-xs font-medium text-gray-400 dark:text-gray-500">
              Nenhum resultado encontrado para "<span className="font-bold">{busca}</span>".
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-4 py-2.5 bg-gray-50/80 dark:bg-slate-900/50 border-t border-gray-100 dark:border-slate-800/80 flex justify-between items-center text-[10px] text-gray-400 font-medium">
          <span>Dica: Use as setas do teclado ou clique para navegar.</span>
          <span>Gateway Imperial</span>
        </div>
      </div>
    </div>
  )
}
