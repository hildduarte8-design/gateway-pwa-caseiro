import { useState, useEffect } from 'react'
import {
  Search,
  User,
  CreditCard,
  ShieldCheck,
  Package,
  ArrowRight,
  X,
  UserX,
  BarChart3,
  Users,
  Settings,
  UserCheck,
  Loader2,
} from 'lucide-react'
import { cacheService } from '../services/cache'

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  usuarioRole?: string
  token?: string
  BACKEND_URL?: string
  onNavegarTab?: (tab: string) => void
  onSelecionarCliente?: (cliente: any) => void
}

export function CommandPalette({
  isOpen,
  onClose,
  usuarioRole,
  token,
  BACKEND_URL,
  onNavegarTab,
  onSelecionarCliente,
}: CommandPaletteProps) {
  const [busca, setBusca] = useState('')
  const [buscandoApi, setBuscandoApi] = useState(false)

  // Token e URL garantidos
  const effectiveToken = token || (typeof window !== 'undefined' ? localStorage.getItem('token') || '' : '')
  const effectiveBackendUrl = BACKEND_URL || import.meta.env.VITE_BACKEND_URL || ''

  // Módulos
  const [clientesApi, setClientesApi] = useState<any[]>([])
  const [desativadosApi, setDesativadosApi] = useState<any[]>([])
  const [servicosApi, setServicosApi] = useState<any[]>([])
  const [faturasApi, setFaturasApi] = useState<any[]>([])

  const isCliente = usuarioRole?.toLowerCase() === 'cliente'
  const eFuncionario = !isCliente

  // Tecla ESC fecha a modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  // Inicializa dados com o cache local ao abrir
  useEffect(() => {
    if (isOpen) {
      setBusca('')
      setClientesApi(cacheService.get<any[]>('admin_clientes_dados') || [])
      setDesativadosApi(cacheService.get<any[]>('admin_clientes_desativados_dados') || [])
      setServicosApi(cacheService.get<any[]>('admin_servicos_dados') || [])
      setFaturasApi(cacheService.get<any[]>('admin_financeiro_dados') || [])
    }
  }, [isOpen])

  // Busca em tempo real no backend ao digitar
  useEffect(() => {
    if (!isOpen || !eFuncionario || !effectiveToken || !effectiveBackendUrl) return

    const termo = busca.trim()
    if (termo.length < 1) return

    const timer = setTimeout(async () => {
      setBuscandoApi(true)

      try {
        const headers = { Authorization: `Bearer ${effectiveToken}` }

        const extraiLista = (payload: any, chaveFallback: string) => {
          if (Array.isArray(payload)) return payload
          if (payload && Array.isArray(payload.data)) return payload.data
          if (payload && Array.isArray(payload[chaveFallback])) return payload[chaveFallback]
          return []
        }

        const [resCli, resDes, resSrv, resFin] = await Promise.allSettled([
          fetch(`${effectiveBackendUrl}/api/admin/clientes`, { headers }).then((r) => r.json()),
          fetch(`${effectiveBackendUrl}/api/admin/clientes-desativados`, { headers }).then((r) => r.json()),
          fetch(`${effectiveBackendUrl}/api/servicos`, { headers }).then((r) => r.json()),
          fetch(`${effectiveBackendUrl}/api/admin/financeiro`, { headers }).then((r) => r.json()),
        ])

        if (resCli.status === 'fulfilled') setClientesApi(extraiLista(resCli.value, 'clientes'))
        if (resDes.status === 'fulfilled') setDesativadosApi(extraiLista(resDes.value, 'clientes'))
        if (resSrv.status === 'fulfilled') setServicosApi(extraiLista(resSrv.value, 'servicos'))
        if (resFin.status === 'fulfilled') setFaturasApi(extraiLista(resFin.value, 'cobrancas'))
      } catch (err) {
        console.error('Erro ao realizar busca global:', err)
      } finally {
        setBuscandoApi(false)
      }
    }, 250)

    return () => clearTimeout(timer)
  }, [busca, isOpen, eFuncionario, effectiveToken, effectiveBackendUrl])

  if (!isOpen || !eFuncionario) return null

  // Mapeamento de rotas de navegação do sistema
  const paginasSistema = [
    { id: 'clientes', nome: 'Clientes Ativos', descricao: 'Gerenciar carteira de clientes', icone: User, acao: () => onNavegarTab?.('clientes') },
    { id: 'financeiro', nome: 'Financeiro & Faturas', descricao: 'Controle de pagamentos e cobranças', icone: CreditCard, acao: () => onNavegarTab?.('financeiro') },
    { id: 'analytics', nome: 'Analytics & Relatórios', descricao: 'Métricas e gráficos de desempenho', icone: BarChart3, acao: () => onNavegarTab?.('analytics') },
    { id: 'servicos', nome: 'Planos & Serviços', descricao: 'Pacotes e valores de assinatura', icone: Package, acao: () => onNavegarTab?.('servicos') },
    { id: 'auditoria', nome: 'Logs de Auditoria', descricao: 'Histórico de ações no sistema', icone: ShieldCheck, acao: () => onNavegarTab?.('auditoria') },
    { id: 'usuarios', nome: 'Gestão de Usuários', descricao: 'Equipe e permissões de acesso', icone: Users, acao: () => onNavegarTab?.('usuarios') },
    { id: 'desativados', nome: 'Clientes Desativados', descricao: 'Lixeira e clientes inativos', icone: UserX, acao: () => onNavegarTab?.('desativados') },
    { id: 'configuracoes', nome: 'Configurações & Perfil', descricao: 'Preferências da conta e marca', icone: Settings, acao: () => onNavegarTab?.('configuracoes') },
  ]

  const termo = busca.trim().toLowerCase()

  // Filtro por Nome, E-mail, Telefone e Pacote
  const clientesFiltrados = termo
    ? clientesApi.filter(
        (c) =>
          c.nome?.toLowerCase().includes(termo) ||
          c.email?.toLowerCase().includes(termo) ||
          c.telefone?.includes(termo) ||
          c.servicoContratado?.toLowerCase().includes(termo)
      ).slice(0, 6)
    : []

  const desativadosFiltrados = termo
    ? desativadosApi.filter(
        (c) =>
          c.nome?.toLowerCase().includes(termo) ||
          c.email?.toLowerCase().includes(termo) ||
          c.telefone?.includes(termo)
      ).slice(0, 3)
    : []

  const servicosFiltrados = termo
    ? servicosApi.filter(
        (s) =>
          s.nome?.toLowerCase().includes(termo) ||
          s.descricao?.toLowerCase().includes(termo) ||
          String(s.valor || '').includes(termo)
      ).slice(0, 3)
    : []

  const faturasFiltradas = termo
    ? faturasApi.filter(
        (f) =>
          f.clienteNome?.toLowerCase().includes(termo) ||
          f.clienteEmail?.toLowerCase().includes(termo) ||
          f.status?.toLowerCase().includes(termo) ||
          String(f.valor || '').includes(termo)
      ).slice(0, 4)
    : []

  const paginasFiltradas = termo
    ? paginasSistema.filter(
        (p) =>
          p.nome.toLowerCase().includes(termo) ||
          p.descricao.toLowerCase().includes(termo)
      )
    : paginasSistema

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

  const temResultados =
    clientesFiltrados.length > 0 ||
    desativadosFiltrados.length > 0 ||
    servicosFiltrados.length > 0 ||
    faturasFiltradas.length > 0 ||
    paginasFiltradas.length > 0

  return (
    <div
      className="fixed inset-0 z-[9999] bg-slate-950/60 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4 transition-all"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0b0f19] border border-gray-200/80 dark:border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Entrada de Texto da Pesquisa */}
        <div className="flex items-center px-4 py-3.5 border-b border-gray-100 dark:border-slate-800/80 gap-3">
          {buscandoApi ? (
            <Loader2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400 animate-spin shrink-0" />
          ) : (
            <Search className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
          )}
          <input
            type="text"
            autoFocus
            placeholder="Pesquise por nome, e-mail, telefone, fatura ou aba..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full bg-transparent text-sm font-bold text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none"
          />
          {busca ? (
            <button
              type="button"
              onClick={() => setBusca('')}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-extrabold text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-md">
              ESC
            </kbd>
          )}
        </div>

        {/* Lista de Resultados */}
        <div className="max-h-[26rem] overflow-y-auto p-3 space-y-4 custom-scrollbar">
          {/* Seção: Clientes Ativos */}
          {clientesFiltrados.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" /> Clientes Ativos
              </p>
              <div className="space-y-1 mt-1">
                {clientesFiltrados.map((cli) => (
                  <button
                    key={cli.id}
                    type="button"
                    onClick={() => handleExecutarCliente(cli)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-indigo-50/70 dark:hover:bg-slate-800/60 group transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-extrabold flex items-center justify-center text-xs shrink-0">
                        {cli.nome?.charAt(0).toUpperCase() || 'C'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 truncate">
                          {cli.nome}
                        </p>
                        <p className="text-[11px] text-gray-400 font-medium truncate">
                          {cli.email ? `${cli.email} • ` : ''}{cli.telefone || 'Sem telefone'}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 opacity-0 group-hover:opacity-100 transition-all shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Seção: Faturas */}
          {faturasFiltradas.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-extrabold text-amber-600 dark:text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5" /> Faturas & Cobranças
              </p>
              <div className="space-y-1 mt-1">
                {faturasFiltradas.map((fat, idx) => (
                  <button
                    key={fat.id || idx}
                    type="button"
                    onClick={() => handleExecutarAtalho(() => onNavegarTab?.('financeiro'))}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-amber-50/70 dark:hover:bg-slate-800/60 group transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-extrabold flex items-center justify-center text-xs shrink-0">
                        R$
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 truncate">
                          {fat.clienteNome || fat.clienteEmail || 'Fatura sem nome'}
                        </p>
                        <p className="text-[11px] text-gray-400 font-medium truncate">
                          Valor: R$ {fat.valor} • Status: {fat.status || 'PENDENTE'}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-amber-600 dark:group-hover:text-amber-400 opacity-0 group-hover:opacity-100 transition-all shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Seção: Serviços */}
          {servicosFiltrados.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5" /> Planos & Serviços
              </p>
              <div className="space-y-1 mt-1">
                {servicosFiltrados.map((srv) => (
                  <button
                    key={srv.id}
                    type="button"
                    onClick={() => handleExecutarAtalho(() => onNavegarTab?.('servicos'))}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-emerald-50/70 dark:hover:bg-slate-800/60 group transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-extrabold flex items-center justify-center text-xs shrink-0">
                        <Package className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 truncate">
                          {srv.nome}
                        </p>
                        <p className="text-[11px] text-gray-400 font-medium truncate">
                          R$ {srv.valor} {srv.descricao ? `• ${srv.descricao}` : ''}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 opacity-0 group-hover:opacity-100 transition-all shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Seção: Clientes Desativados */}
          {desativadosFiltrados.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-extrabold text-rose-600 dark:text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                <UserX className="w-3.5 h-3.5" /> Clientes Desativados
              </p>
              <div className="space-y-1 mt-1">
                {desativadosFiltrados.map((cli) => (
                  <button
                    key={cli.id}
                    type="button"
                    onClick={() => handleExecutarAtalho(() => onNavegarTab?.('desativados'))}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-rose-50/70 dark:hover:bg-slate-800/60 group transition-all cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <UserX className="w-4 h-4 text-rose-500 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-gray-900 dark:text-white group-hover:text-rose-600 dark:group-hover:text-rose-400 truncate">
                          {cli.nome}
                        </p>
                        <p className="text-[11px] text-gray-400 font-medium truncate">
                          {cli.email ? `${cli.email} • ` : ''}{cli.telefone || 'Sem telefone'}
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-rose-600 dark:group-hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-all shrink-0 ml-2" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Seção: Páginas do Sistema */}
          {paginasFiltradas.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-extrabold text-gray-400 dark:text-gray-500 uppercase tracking-wider">
                Navegação do Sistema
              </p>
              <div className="space-y-1 mt-1">
                {paginasFiltradas.map((p) => {
                  const Icone = p.icone
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleExecutarAtalho(p.acao)}
                      className="w-full flex items-center justify-between p-2.5 rounded-xl text-left hover:bg-gray-100/80 dark:hover:bg-slate-800/60 group transition-all cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Icone className="w-4 h-4 text-gray-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-gray-700 dark:text-gray-200 group-hover:text-gray-900 dark:group-hover:text-white truncate">
                            {p.nome}
                          </p>
                          <p className="text-[11px] text-gray-400 font-medium truncate">
                            {p.descricao}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-300 group-hover:text-gray-600 dark:group-hover:text-gray-300 opacity-0 group-hover:opacity-100 transition-all shrink-0 ml-2" />
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Sem resultados */}
          {termo && !temResultados && !buscandoApi && (
            <div className="p-8 text-center text-xs font-medium text-gray-400 dark:text-gray-500">
              Nenhum registro encontrado para "<span className="font-bold">{busca}</span>".
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-4 py-2.5 bg-gray-50/80 dark:bg-slate-900/50 border-t border-gray-100 dark:border-slate-800/80 flex justify-between items-center text-[10px] text-gray-400 font-medium">
          <span>Pesquisa global em tempo real ativa.</span>
          <span>Gateway Imperial</span>
        </div>
      </div>
    </div>
  )
}
