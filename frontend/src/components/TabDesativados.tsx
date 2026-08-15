import { useState, useEffect, useMemo } from 'react'
import {
  UserX,
  RefreshCw,
  Loader2,
  Search,
  RotateCcw,
  Trash2,
  Ban,
} from 'lucide-react'
import EmptyState from './EmptyState'
import ModalReativarAssinatura from './ModalReativarAssinatura'
import { ModalConfirmaExpurgo } from './ModalConfirmaExpurgo'

interface ClienteAdmin {
  id: number
  nome: string
  email: string | null
  telefone: string
  servicoContratado: string | null
  deletadoEm?: string | null
  diaVencimento?: number | null
}

interface TabDesativadosProps {
  token: string
  onMensagem: (msg: { tipo: 'erro' | 'sucesso'; texto: string }) => void
  onUpdateAnalytics: () => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

// ============================================================
// ⚡ CACHE GLOBAL PARA CLIENTES DESATIVADOS
// ============================================================
let cacheDesativadosGlobal: ClienteAdmin[] | null = null

export default function TabDesativados({ token, onMensagem, onUpdateAnalytics }: TabDesativadosProps) {
  const [clientesDesativados, setClientesDesativados] = useState<ClienteAdmin[]>(cacheDesativadosGlobal || [])
  const [carregandoDesativados, setCarregandoDesativados] = useState<boolean>(!cacheDesativadosGlobal)

  // Filtros e Paginação
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // Modais
  const [clienteParaReativar, setClienteParaReativar] = useState<ClienteAdmin | null>(null)
  const [clienteParaExpurgar, setClienteParaExpurgar] = useState<number | null>(null)

  // ============ BUSCA DE DESATIVADOS ============
  const buscarClientesDesativados = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao && cacheDesativadosGlobal) {
      setClientesDesativados(cacheDesativadosGlobal)
      setCarregandoDesativados(false)
      return
    }

    setCarregandoDesativados(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/clientes-desativados`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        const lista = data.data || []

        cacheDesativadosGlobal = lista
        setClientesDesativados(lista)
      }
    } catch (err) {
      console.error('Erro ao buscar desativados:', err)
    } finally {
      setCarregandoDesativados(false)
    }
  }

  useEffect(() => {
    buscarClientesDesativados()
  }, [])

  // ============ APÓS REATIVAR COM SUCESSO ============
  const handleReativarSucesso = async () => {
    onMensagem({ tipo: 'sucesso', texto: `Cliente reativado com sucesso!` })
    cacheDesativadosGlobal = null
    await buscarClientesDesativados(true)
    onUpdateAnalytics()
  }

  // ============ FILTRO E PAGINAÇÃO MEMOIZADA ============
  const clientesFiltrados = useMemo(() => {
    return clientesDesativados.filter(
      (c) =>
        c.nome.toLowerCase().includes(filtroBusca.toLowerCase()) ||
        (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) ||
        c.telefone.includes(filtroBusca)
    )
  }, [clientesDesativados, filtroBusca])

  const totalPaginas = Math.ceil(clientesFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const clientesPaginados = clientesFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  useEffect(() => {
    setPaginaAtual(1)
  }, [filtroBusca, itensPorPagina])

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <UserX className="w-6 h-6 text-rose-500 shrink-0" /> Clientes Desativados
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">
            Histórico de contas canceladas. Reative assinaturas ou aplique o expurgo LGPD.
          </p>
        </div>

        <button
          type="button"
          onClick={() => buscarClientesDesativados(true)}
          disabled={carregandoDesativados}
          className="px-3.5 py-2.5 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all active:scale-95 cursor-pointer shadow-xs disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 flex items-center gap-2"
        >
          {carregandoDesativados ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
          ) : (
            <RefreshCw className="w-4 h-4 shrink-0" />
          )}
          <span>Atualizar</span>
        </button>
      </div>

      {/* Barra de Ferramentas (Toolbar) */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs">
        <div className="w-full sm:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Buscar por nome, email ou telefone..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
            value={filtroBusca}
            onChange={(e) => setFiltroBusca(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-400 w-full sm:w-auto">
          <label htmlFor="itensPorPagina" className="whitespace-nowrap">
            Mostrar:
          </label>
          <select
            id="itensPorPagina"
            value={itensPorPagina}
            onChange={(e) => setItensPorPagina(Number(e.target.value))}
            className="bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer text-gray-900 dark:text-white font-bold"
          >
            <option value={10}>10</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Conteúdo Adaptativo: Cards no Mobile / Tabela no Desktop */}
      <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-xs">
        {carregandoDesativados ? (
          <div className="p-12 text-center text-xs sm:text-sm font-medium text-gray-500">
            Carregando histórico...
          </div>
        ) : clientesPaginados.length === 0 ? (
          <div className="p-12 text-center">
            <EmptyState
              icone={filtroBusca ? '🔍' : '✅'}
              titulo={filtroBusca ? 'Nenhum encontrado' : 'Nenhum cliente desativado'}
              subtitulo={filtroBusca ? 'Tente outro termo.' : 'Clientes removidos aparecerão aqui.'}
            />
          </div>
        ) : (
          <>
            {/* Visualização Mobile: Cards empilhados */}
            <div className="grid grid-cols-1 gap-3 md:hidden p-3">
              {clientesPaginados.map((cliente) => (
                <div
                  key={cliente.id}
                  className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-4 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 flex flex-col gap-3"
                >
                  {/* Cabeçalho do Card */}
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h4 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white">
                        {cliente.nome}
                      </h4>
                      <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">
                        ID: #{cliente.id}
                      </p>
                    </div>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-gray-100/80 text-gray-800 dark:bg-slate-800 dark:text-gray-300 border border-gray-200/80 dark:border-slate-700 shrink-0">
                      {cliente.servicoContratado || 'Nenhum'}
                    </span>
                  </div>

                  {/* Informações de Contato e Data */}
                  <div className="grid grid-cols-2 gap-2 text-xs py-2 border-t border-b border-gray-100 dark:border-slate-800/60">
                    <div>
                      <p className="text-[10px] uppercase font-extrabold text-gray-400">Contato</p>
                      <p className="font-extrabold text-gray-800 dark:text-gray-200 truncate">
                        {cliente.telefone || 'Sem telefone'}
                      </p>
                      {cliente.email && (
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                          {cliente.email}
                        </p>
                      )}
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-extrabold text-gray-400">Desativação</p>
                      <p className="font-extrabold text-rose-600 dark:text-rose-400">
                        {cliente.deletadoEm ? new Date(cliente.deletadoEm).toLocaleDateString('pt-BR') : '-'}
                      </p>
                    </div>
                  </div>

                  {/* Botões de Ação Mobile */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setClienteParaReativar(cliente)}
                      className="py-2.5 px-3 bg-emerald-50/80 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-900/50 rounded-xl text-xs font-extrabold hover:bg-emerald-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Reativar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setClienteParaExpurgar(cliente.id)}
                      className="py-2.5 px-3 bg-rose-50/80 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900/50 rounded-xl text-xs font-extrabold hover:bg-rose-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Excluir</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Visualização Desktop: Tabela limpa */}
            <div className="hidden md:block overflow-x-auto min-h-[300px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/60 dark:bg-slate-900/60 border-b border-gray-200/60 dark:border-slate-800/80">
                    <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Cliente
                    </th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Contato
                    </th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Serviço / Desativação
                    </th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {clientesPaginados.map((cliente) => (
                    <tr
                      key={cliente.id}
                      className="border-b border-gray-200/60 dark:border-slate-800/60 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors group"
                    >
                      {/* Coluna Cliente */}
                      <td className="p-4">
                        <div>
                          <p className="font-extrabold text-gray-900 dark:text-white text-sm">{cliente.nome}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">
                            ID: #{cliente.id}
                          </p>
                        </div>
                      </td>

                      {/* Coluna Contato */}
                      <td className="p-4">
                        <p className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200">
                          {cliente.telefone || 'Sem telefone'}
                        </p>
                        {cliente.email && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{cliente.email}</p>
                        )}
                      </td>

                      {/* Coluna Serviço / Desativação */}
                      <td className="p-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-gray-100/80 text-gray-800 dark:bg-slate-800 dark:text-gray-300 border border-gray-200/80 dark:border-slate-700">
                          {cliente.servicoContratado || 'Nenhum'}
                        </span>
                        {cliente.deletadoEm && (
                          <p className="text-xs text-rose-600 dark:text-rose-400 mt-1.5 flex items-center gap-1 font-bold">
                            <Ban className="w-3.5 h-3.5 shrink-0" />
                            <span>Desativado em {new Date(cliente.deletadoEm).toLocaleDateString('pt-BR')}</span>
                          </p>
                        )}
                      </td>

                      {/* Coluna Ações */}
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setClienteParaReativar(cliente)}
                            className="px-3 py-1.5 text-xs font-extrabold bg-emerald-50/80 text-emerald-800 rounded-xl hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-900/50 transition-all active:scale-95 cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>Reativar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setClienteParaExpurgar(cliente.id)}
                            title="LGPD C-02: Deletar permanentemente"
                            className="px-3 py-1.5 text-xs font-extrabold bg-rose-50/80 text-rose-800 rounded-xl hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900/50 transition-all active:scale-95 cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Excluir</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Rodapé da Paginação */}
      {totalPaginas > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md shadow-xs gap-4">
          <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">
            Mostrando <span className="font-extrabold text-gray-900 dark:text-white">{clientesFiltrados.length === 0 ? 0 : indexInicio + 1}</span> até{' '}
            <span className="font-extrabold text-gray-900 dark:text-white">
              {Math.min(indexInicio + itensPorPagina, clientesFiltrados.length)}
            </span>{' '}
            de <span className="font-extrabold text-gray-900 dark:text-white">{clientesFiltrados.length}</span> registros
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPaginaAtual((prev) => Math.max(prev - 1, 1))}
              disabled={paginaAtual === 1}
              className="px-3.5 py-1.5 rounded-xl border border-gray-200/80 dark:border-slate-800 text-xs font-bold hover:bg-white dark:hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 cursor-pointer text-gray-700 dark:text-gray-300 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Anterior
            </button>
            <span className="text-xs font-extrabold text-gray-600 dark:text-gray-400 px-2">
              Página {paginaAtual} de {totalPaginas}
            </span>
            <button
              type="button"
              onClick={() => setPaginaAtual((prev) => Math.min(prev + 1, totalPaginas))}
              disabled={paginaAtual === totalPaginas}
              className="px-3.5 py-1.5 rounded-xl border border-gray-200/80 dark:border-slate-800 text-xs font-bold hover:bg-white dark:hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 cursor-pointer text-gray-700 dark:text-gray-300 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Próxima
            </button>
          </div>
        </div>
      )}

      {/* ============ MODAL: REATIVAR COM NOVO DIA ============ */}
      {clienteParaReativar && (
        <ModalReativarAssinatura
          clienteId={clienteParaReativar.id}
          clienteNome={clienteParaReativar.nome}
          diaAtual={clienteParaReativar.diaVencimento ?? null}
          token={token}
          onReativar={handleReativarSucesso}
          onFechar={() => setClienteParaReativar(null)}
          loading={false}
        />
      )}

      {/* ============ MODAL EXPURGO LGPD ============ */}
      {clienteParaExpurgar && (
        <ModalConfirmaExpurgo
          clienteId={clienteParaExpurgar}
          clienteNome={clientesDesativados.find((c) => c.id === clienteParaExpurgar)?.nome || 'Cliente Desconhecido'}
          isOpen={true}
          token={token}
          onClose={() => setClienteParaExpurgar(null)}
          onExpurgoCompleto={() => {
            setClienteParaExpurgar(null)
            cacheDesativadosGlobal = null
            buscarClientesDesativados(true)
            onUpdateAnalytics()
          }}
        />
      )}
    </div>
  )
}
