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
import { useDesativados } from '../hooks/useDesativados'

interface TabDesativadosProps {
  token: string
  onMensagem: (msg: { tipo: 'erro' | 'sucesso'; texto: string }) => void
  onUpdateAnalytics: () => void
}

export default function TabDesativados({ token, onMensagem, onUpdateAnalytics }: TabDesativadosProps) {
  const d = useDesativados({ token, onMensagem, onUpdateAnalytics })

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <UserX className="w-6 h-6 text-rose-500 shrink-0" />
            <span>Clientes Desativados</span>
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">
            Histórico de contas canceladas. Reative assinaturas ou aplique o expurgo LGPD.
          </p>
        </div>

        <button
          type="button"
          onClick={() => d.buscarClientesDesativados(true)}
          disabled={d.carregandoDesativados}
          className="px-3.5 py-2.5 bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all active:scale-95 cursor-pointer shadow-xs disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 flex items-center gap-2"
        >
          {d.carregandoDesativados ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
          ) : (
            <RefreshCw className="w-4 h-4 shrink-0" />
          )}
          <span>Atualizar</span>
        </button>
      </div>

      {/* Barra de Ferramentas (Toolbar) */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/90 dark:bg-[#0b0f19]/90 p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs">
        <div className="w-full sm:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Buscar por nome, email ou telefone..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
            value={d.filtroBusca}
            onChange={(e) => d.setFiltroBusca(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-400 w-full sm:w-auto">
          <label htmlFor="itensPorPagina" className="whitespace-nowrap">
            Mostrar:
          </label>
          <select
            id="itensPorPagina"
            value={d.itensPorPagina}
            onChange={(e) => d.setItensPorPagina(Number(e.target.value))}
            className="bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer text-gray-900 dark:text-white font-bold"
          >
            <option value={10}>10</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Conteúdo Adaptativo */}
      <div className="bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-xs">
        {d.carregandoDesativados ? (
          <div className="p-12 text-center text-xs sm:text-sm font-medium text-gray-500">
            Carregando histórico...
          </div>
        ) : d.clientesPaginados.length === 0 ? (
          <div className="p-12 text-center">
            <EmptyState
              icone={d.filtroBusca ? '🔍' : '✅'}
              titulo={d.filtroBusca ? 'Nenhum encontrado' : 'Nenhum cliente desativado'}
              subtitulo={d.filtroBusca ? 'Tente outro termo.' : 'Clientes removidos aparecerão aqui.'}
            />
          </div>
        ) : (
          <>
            {/* Visualização Mobile: Cards empilhados */}
            <div className="grid grid-cols-1 gap-3 md:hidden p-3">
              {d.clientesPaginados.map((cliente) => (
                <div
                  key={cliente.id}
                  className="bg-white dark:bg-slate-900/90 p-4 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 flex flex-col gap-3"
                >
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

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => d.setClienteParaReativar(cliente)}
                      className="py-2.5 px-3 bg-emerald-50/80 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-900/50 rounded-xl text-xs font-extrabold hover:bg-emerald-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    >
                      <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                      <span>Reativar</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => d.setClienteParaExpurgar(cliente.id)}
                      className="py-2.5 px-3 bg-rose-50/80 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900/50 rounded-xl text-xs font-extrabold hover:bg-rose-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Excluir</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Visualização Desktop: Tabela */}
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
                  {d.clientesPaginados.map((cliente) => (
                    <tr
                      key={cliente.id}
                      className="border-b border-gray-200/60 dark:border-slate-800/60 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors group"
                    >
                      <td className="p-4">
                        <div>
                          <p className="font-extrabold text-gray-900 dark:text-white text-sm">{cliente.nome}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">
                            ID: #{cliente.id}
                          </p>
                        </div>
                      </td>

                      <td className="p-4">
                        <p className="text-xs sm:text-sm font-bold text-gray-800 dark:text-gray-200">
                          {cliente.telefone || 'Sem telefone'}
                        </p>
                        {cliente.email && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{cliente.email}</p>
                        )}
                      </td>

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

                      <td className="p-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => d.setClienteParaReativar(cliente)}
                            className="px-3 py-1.5 text-xs font-extrabold bg-emerald-50/80 text-emerald-800 rounded-xl hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-900/50 transition-all active:scale-95 cursor-pointer flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                          >
                            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                            <span>Reativar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => d.setClienteParaExpurgar(cliente.id)}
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
      {d.totalPaginas > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl bg-white/90 dark:bg-[#0b0f19]/90 shadow-xs gap-4">
          <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">
            Mostrando <span className="font-extrabold text-gray-900 dark:text-white">{d.clientesFiltrados.length === 0 ? 0 : d.indexInicio + 1}</span> até{' '}
            <span className="font-extrabold text-gray-900 dark:text-white">
              {Math.min(d.indexInicio + d.itensPorPagina, d.clientesFiltrados.length)}
            </span>{' '}
            de <span className="font-extrabold text-gray-900 dark:text-white">{d.clientesFiltrados.length}</span> registros
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => d.setPaginaAtual(Math.max(d.paginaAtual - 1, 1))}
              disabled={d.paginaAtual === 1}
              className="px-3.5 py-1.5 rounded-xl border border-gray-200/80 dark:border-slate-800 text-xs font-bold hover:bg-white dark:hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 cursor-pointer text-gray-700 dark:text-gray-300 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Anterior
            </button>
            <span className="text-xs font-extrabold text-gray-600 dark:text-gray-400 px-2">
              Página {d.paginaAtual} de {d.totalPaginas}
            </span>
            <button
              type="button"
              onClick={() => d.setPaginaAtual(Math.min(d.paginaAtual + 1, d.totalPaginas))}
              disabled={d.paginaAtual === d.totalPaginas}
              className="px-3.5 py-1.5 rounded-xl border border-gray-200/80 dark:border-slate-800 text-xs font-bold hover:bg-white dark:hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 cursor-pointer text-gray-700 dark:text-gray-300 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              Próxima
            </button>
          </div>
        </div>
      )}

      {/* MODAL: REATIVAR COM NOVO DIA */}
      {d.clienteParaReativar && (
        <ModalReativarAssinatura
          clienteId={d.clienteParaReativar.id}
          clienteNome={d.clienteParaReativar.nome}
          diaAtual={d.clienteParaReativar.diaVencimento ?? null}
          token={token}
          onReativar={d.handleReativarSucesso}
          onFechar={() => d.setClienteParaReativar(null)}
          loading={false}
        />
      )}

      {/* MODAL EXPURGO LGPD */}
      {d.clienteParaExpurgar && (
        <ModalConfirmaExpurgo
          clienteId={d.clienteParaExpurgar}
          clienteNome={d.clientesDesativados.find((c) => c.id === d.clienteParaExpurgar)?.nome || 'Cliente Desconhecido'}
          isOpen={true}
          token={token}
          onClose={() => d.setClienteParaExpurgar(null)}
          onExpurgoCompleto={d.handleExpurgoSucesso}
        />
      )}
    </div>
  )
}
