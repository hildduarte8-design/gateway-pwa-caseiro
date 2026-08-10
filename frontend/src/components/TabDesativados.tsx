import { useState, useEffect, useMemo } from 'react'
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
        headers: { Authorization: `Bearer ${token}` }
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
    return clientesDesativados.filter((c) =>
      c.nome.toLowerCase().includes(filtroBusca.toLowerCase()) ||
      (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) ||
      c.telefone.includes(filtroBusca)
    )
  }, [clientesDesativados, filtroBusca])

  const totalPaginas = Math.ceil(clientesFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const clientesPaginados = clientesFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  useEffect(() => { setPaginaAtual(1) }, [filtroBusca, itensPorPagina])

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            🚫 Clientes Desativados
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Histórico de contas canceladas. Reative assinaturas ou aplique o expurgo LGPD.
          </p>
        </div>
        
        <button 
          onClick={() => buscarClientesDesativados(true)} 
          disabled={carregandoDesativados} 
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm disabled:opacity-50"
        >
          {carregandoDesativados ? '⏳...' : '🔄 Atualizar'}
        </button>
      </div>

      {/* Barra de Ferramentas (Toolbar) */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-800 p-4 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm">
        <div className="w-full sm:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-gray-400">🔍</span>
          </div>
          <input
            type="text"
            placeholder="Buscar por nome, email ou telefone..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-gray-900 dark:text-white"
            value={filtroBusca}
            onChange={(e) => setFiltroBusca(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 w-full sm:w-auto">
          <span>Mostrar:</span>
          <select 
            value={itensPorPagina} 
            onChange={(e) => setItensPorPagina(Number(e.target.value))} 
            className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg p-1.5 focus:ring-indigo-500 outline-none cursor-pointer text-gray-900 dark:text-white"
          >
            <option value={10}>10</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 📱 TABELA MUTANTE: CARDS NO MOBILE / TABELA NO DESKTOP    */}
      {/* ========================================================= */}
      <div>
        {carregandoDesativados ? (
          <div className="bg-white dark:bg-slate-800 p-12 rounded-xl text-center text-gray-500 border border-gray-100 dark:border-slate-700 shadow-sm">
            Carregando histórico...
          </div>
        ) : clientesPaginados.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 p-12 rounded-xl text-center border border-gray-100 dark:border-slate-700 shadow-sm">
            <EmptyState icone={filtroBusca ? "🔍" : "✅"} titulo={filtroBusca ? "Nenhum encontrado" : "Nenhum cliente desativado"} subtitulo={filtroBusca ? "Tente outro termo." : "Clientes removidos aparecerão aqui."} />
          </div>
        ) : (
          <>
            {/* 📱 VISÃO MOBILE: Cards Empilhados (Zero rolagem horizontal) */}
            <div className="grid grid-cols-1 gap-3 md:hidden">
              {clientesPaginados.map((cliente) => (
                <div 
                  key={cliente.id}
                  className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-gray-200/80 dark:border-slate-700 flex flex-col gap-3"
                >
                  {/* Cabeçalho do Card */}
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-extrabold text-base text-gray-900 dark:text-white">
                        {cliente.nome}
                      </h4>
                      <p className="text-xs text-gray-400">ID: #{cliente.id}</p>
                    </div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-300">
                      {cliente.servicoContratado || 'Nenhum'}
                    </span>
                  </div>

                  {/* Informações de Contato e Data */}
                  <div className="grid grid-cols-2 gap-2 text-xs py-1 border-t border-b border-gray-100 dark:border-slate-700/60">
                    <div>
                      <p className="text-[10px] uppercase font-bold text-gray-400">Contato</p>
                      <p className="font-semibold text-gray-700 dark:text-gray-300 truncate">{cliente.telefone || 'Sem telefone'}</p>
                      {cliente.email && <p className="text-[11px] text-gray-500 truncate">{cliente.email}</p>}
                    </div>
                    <div>
                      <p className="text-[10px] uppercase font-bold text-gray-400">Desativação</p>
                      <p className="font-semibold text-red-600 dark:text-red-400">
                        {cliente.deletadoEm ? new Date(cliente.deletadoEm).toLocaleDateString('pt-BR') : '-'}
                      </p>
                    </div>
                  </div>

                  {/* Botões de Ação Mobile (Largura total, fáceis de tocar) */}
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => setClienteParaReativar(cliente)}
                      className="py-2.5 px-3 bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 rounded-xl text-xs font-bold hover:bg-emerald-100 transition-colors flex items-center justify-center gap-1.5"
                    >
                      ↩️ Reativar
                    </button>
                    <button
                      onClick={() => setClienteParaExpurgar(cliente.id)}
                      className="py-2.5 px-3 bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400 rounded-xl text-xs font-bold hover:bg-red-100 transition-colors flex items-center justify-center gap-1.5"
                    >
                      🗑️ Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* 💻 VISÃO DESKTOP: Tabela Clássica Limpa */}
            <div className="hidden md:block bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-700">
                    <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Cliente</th>
                    <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Contato</th>
                    <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Serviço / Desativação</th>
                    <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {clientesPaginados.map((cliente) => (
                    <tr key={cliente.id} className="border-b border-gray-200 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors group">
                      
                      {/* Coluna Cliente */}
                      <td className="p-4">
                        <div>
                          <p className="font-bold text-gray-900 dark:text-white text-sm">{cliente.nome}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">ID: #{cliente.id}</p>
                        </div>
                      </td>

                      {/* Coluna Contato */}
                      <td className="p-4">
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{cliente.telefone || 'Sem telefone'}</p>
                        {cliente.email && <p className="text-xs text-gray-500 dark:text-gray-400">{cliente.email}</p>}
                      </td>

                      {/* Coluna Serviço / Desativação */}
                      <td className="p-4">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700 dark:bg-slate-700 dark:text-gray-300 border border-gray-200 dark:border-slate-600">
                          {cliente.servicoContratado || 'Nenhum'}
                        </span>
                        {cliente.deletadoEm && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-1.5 flex items-center gap-1 font-medium">
                            🛑 Desativado em {new Date(cliente.deletadoEm).toLocaleDateString('pt-BR')}
                          </p>
                        )}
                      </td>

                      {/* Coluna Ações */}
                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setClienteParaReativar(cliente)}
                            className="px-3 py-1.5 text-xs font-bold bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:hover:bg-emerald-900/50 transition-colors border border-emerald-100 dark:border-emerald-800/50"
                          >
                            ↩️ Reativar
                          </button>
                          <button
                            onClick={() => setClienteParaExpurgar(cliente.id)}
                            title="LGPD C-02: Deletar permanentemente"
                            className="px-3 py-1.5 text-xs font-bold bg-red-50 text-red-700 rounded-lg hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 transition-colors border border-red-100 dark:border-red-800/50"
                          >
                            🗑️ Excluir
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
        <div className="flex flex-col sm:flex-row justify-between items-center p-4 border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 gap-4 shadow-sm">
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Mostrando <span className="font-bold text-gray-900 dark:text-white">{clientesFiltrados.length === 0 ? 0 : indexInicio + 1}</span> até <span className="font-bold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, clientesFiltrados.length)}</span> de <span className="font-bold text-gray-900 dark:text-white">{clientesFiltrados.length}</span> registros
          </span>
          
          <div className="flex items-center gap-2">
            <button onClick={() => setPaginaAtual(prev => Math.max(prev - 1, 1))} disabled={paginaAtual === 1} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm">
              Anterior
            </button>
            <span className="text-sm font-medium text-gray-600 dark:text-gray-400 px-2">
              Página {paginaAtual} de {totalPaginas}
            </span>
            <button onClick={() => setPaginaAtual(prev => Math.min(prev + 1, totalPaginas))} disabled={paginaAtual === totalPaginas} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm">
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
          clienteNome={clientesDesativados.find(c => c.id === clienteParaExpurgar)?.nome || 'Cliente Desconhecido'}
          isOpen={true}
          token={token}
          onClose={() => setClienteParaExpurgar(null)}
          onExpurgoCompleto={() => {
            setClienteParaExpurgar(null);
            cacheDesativadosGlobal = null; 
            buscarClientesDesativados(true);
            onUpdateAnalytics();
          }}
        />
      )}
    </div>
  )
}
