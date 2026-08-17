import React, { useState, useEffect, useMemo } from 'react'
import {
  Package,
  Plus,
  RefreshCw,
  Loader2,
  Sparkles,
  Search,
  Users,
  Pencil,
  Trash2,
  ChevronUp,
} from 'lucide-react'
import { useServicos } from '../hooks/useServicos'
import { FormServico } from './FormServico'
import { ListaClientesServico } from './ListaClientesServico'
import { ModalConfirmacao } from './ModalConfirmacao'
import EmptyState from './EmptyState'

interface TabServicosProps {
  token: string
  onMensagem: (msg: any) => void
  BACKEND_URL: string
}

export const TabServicos: React.FC<TabServicosProps> = ({ token, onMensagem, BACKEND_URL }) => {
  const {
    servicos,
    carregando,
    salvando,
    buscarServicos,
    criarServico,
    editarServico,
    deletarServico,
  } = useServicos({ token, BACKEND_URL, onMensagem })

  // Filtros e Paginação
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // Estados de UI
  const [mostrarFormNovoServico, setMostrarFormNovoServico] = useState(false)
  const [editando, setEditando] = useState<number | null>(null)
  const [servicoExpandido, setServicoExpandido] = useState<number | null>(null)

  // Estado para exclusão via modal customizado
  const [servicoParaDeletar, setServicoParaDeletar] = useState<{ id: number; nome: string } | null>(null)
  const [deletando, setDeletando] = useState(false)

  const servicosFiltrados = useMemo(() => {
    return servicos.filter(
      (s) =>
        s.nome.toLowerCase().includes(filtroBusca.toLowerCase()) ||
        (s.descricao && s.descricao.toLowerCase().includes(filtroBusca.toLowerCase())) ||
        s.preco.toString().includes(filtroBusca)
    )
  }, [servicos, filtroBusca])

  const totalPaginas = Math.ceil(servicosFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const servicosPaginados = servicosFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  useEffect(() => {
    setPaginaAtual(1)
  }, [filtroBusca, itensPorPagina])

  const precisaPaginacao = servicosFiltrados.length > 10

  const handleSalvarNovoServico = async (nome: string, preco: string, descricao: string) => {
    const sucesso = await criarServico(nome, preco, descricao)
    if (sucesso) setMostrarFormNovoServico(false)
  }

  const handleSalvarEdicaoServico = async (
    id: number,
    nome: string,
    preco: string,
    descricao: string
  ) => {
    const sucesso = await editarServico(id, nome, preco, descricao)
    if (sucesso) setEditando(null)
  }

  const handleConfirmarExclusao = async () => {
    if (!servicoParaDeletar) return
    setDeletando(true)
    const sucesso = await deletarServico(servicoParaDeletar.id)
    setDeletando(false)
    if (sucesso) setServicoParaDeletar(null)
  }

  return (
    <div className="space-y-6">
      {/* Modal Customizado de Confirmação */}
      <ModalConfirmacao
        aberto={!!servicoParaDeletar}
        titulo="Excluir Serviço Permanentemente"
        mensagem="Tem certeza que deseja remover este serviço? Esta ação não poderá ser desfeita."
        itemNome={servicoParaDeletar?.nome}
        carregando={deletando}
        onConfirmar={handleConfirmarExclusao}
        onCancelar={() => setServicoParaDeletar(null)}
      />

      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <Package className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Planos e Serviços</span>
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">
            Cadastre os pacotes que serão vendidos e vinculados às assinaturas.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {!mostrarFormNovoServico && editando === null && (
            <button
              type="button"
              onClick={() => setMostrarFormNovoServico(true)}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-sm shadow-indigo-600/30 cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Novo Serviço</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => buscarServicos(true)}
            disabled={carregando}
            className="px-3.5 py-2.5 bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all active:scale-95 cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            title="Atualizar lista"
          >
            {carregando ? (
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
            ) : (
              <RefreshCw className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      </div>

      {/* Formulário de Criação */}
      {mostrarFormNovoServico && (
        <div className="bg-white/90 dark:bg-[#0b0f19]/90 border border-indigo-200/70 dark:border-indigo-900/50 rounded-2xl p-5 sm:p-6 shadow-xs transition-all">
          <h4 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight mb-4">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Criar Novo Serviço</span>
          </h4>
          <FormServico
            salvando={salvando}
            onSubmit={handleSalvarNovoServico}
            onCancelar={() => setMostrarFormNovoServico(false)}
          />
        </div>
      )}

      {/* Barra de Busca */}
      {!mostrarFormNovoServico && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/90 dark:bg-[#0b0f19]/90 p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs">
          <div className="w-full sm:w-96 relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              type="text"
              placeholder="Buscar serviço por nome, preço..."
              className="w-full pl-9 pr-4 py-2 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
              value={filtroBusca}
              onChange={(e) => setFiltroBusca(e.target.value)}
            />
          </div>

          {precisaPaginacao && (
            <div className="flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-400 w-full sm:w-auto">
              <span>Mostrar:</span>
              <select
                value={itensPorPagina}
                onChange={(e) => setItensPorPagina(Number(e.target.value))}
                className="bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer text-gray-900 dark:text-white font-bold"
              >
                <option value={10}>10</option>
                <option value={30}>30</option>
                <option value={50}>50</option>
              </select>
            </div>
          )}
        </div>
      )}

      {/* Tabela e Lista */}
      {!mostrarFormNovoServico && (
        <div>
          {carregando ? (
            <div className="bg-white/90 dark:bg-[#0b0f19]/90 p-12 rounded-2xl text-center text-xs sm:text-sm font-medium text-gray-500 border border-gray-200/60 dark:border-slate-800/80 shadow-xs">
              Carregando serviços...
            </div>
          ) : servicosPaginados.length === 0 ? (
            <div className="bg-white/90 dark:bg-[#0b0f19]/90 p-12 rounded-2xl text-center border border-gray-200/60 dark:border-slate-800/80 shadow-xs">
              <EmptyState
                icone={filtroBusca ? '🔍' : '📦'}
                titulo={filtroBusca ? 'Nenhum pacote encontrado' : 'Nenhum serviço cadastrado'}
                subtitulo={
                  filtroBusca ? 'Tente buscar por outro termo.' : 'Crie o primeiro serviço para começar a faturar.'
                }
              />
            </div>
          ) : (
            <>
              {/* VISÃO MOBILE: Cards Empilhados */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {servicosPaginados.map((servico) => (
                  <div
                    key={servico.id}
                    className="bg-white/90 dark:bg-[#0b0f19]/90 p-4 sm:p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 flex flex-col gap-3"
                  >
                    {editando === servico.id ? (
                      <FormServico
                        nomeInicial={servico.nome}
                        precoInicial={Number(servico.preco || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        descricaoInicial={servico.descricao}
                        salvando={salvando}
                        onSubmit={(n, p, d) => handleSalvarEdicaoServico(servico.id, n, p, d)}
                        onCancelar={() => setEditando(null)}
                      />
                    ) : (
                      <>
                        <div className="flex justify-between items-start gap-2">
                          <div>
                            <h4 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white">
                              {servico.nome}
                            </h4>
                            {servico.descricao && (
                              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-1">
                                {servico.descricao}
                              </p>
                            )}
                          </div>
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-extrabold bg-emerald-100/80 text-emerald-800 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60 shrink-0">
                            R$ {Number(servico.preco || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>

                        {/* Botões Mobile */}
                        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-gray-100 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={() => setServicoExpandido(servicoExpandido === servico.id ? null : servico.id)}
                            className="py-2 px-2 bg-indigo-50/80 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 rounded-xl text-xs font-bold hover:bg-indigo-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                          >
                            <Users className="w-3.5 h-3.5 shrink-0" />
                            <span>Clientes</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditando(servico.id)}
                            className="py-2 px-2 bg-amber-50/80 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 rounded-xl text-xs font-bold hover:bg-amber-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setServicoParaDeletar({ id: servico.id, nome: servico.nome })}
                            className="py-2 px-2 bg-rose-50/80 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Excluir</span>
                          </button>
                        </div>

                        {/* Expansão Mobile Clientes */}
                        {servicoExpandido === servico.id && (
                          <div className="mt-2 pt-3 border-t border-gray-200/80 dark:border-slate-800">
                            <ListaClientesServico
                              servicoId={servico.id}
                              servicoNome={servico.nome}
                              token={token}
                              BACKEND_URL={BACKEND_URL}
                              onClose={() => setServicoExpandido(null)}
                            />
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>

              {/* VISÃO DESKTOP: Tabela */}
              <div className="hidden md:block bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-xs">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/60 dark:bg-slate-900/60 border-b border-gray-200/60 dark:border-slate-800/80">
                      <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-1/3">
                        Pacote
                      </th>
                      <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                        Valor Mensal
                      </th>
                      <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">
                        Gestão
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {servicosPaginados.map((servico) => (
                      <React.Fragment key={servico.id}>
                        <tr className="border-b border-gray-200/60 dark:border-slate-800/60 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                          {editando === servico.id ? (
                            <td colSpan={3} className="p-4 bg-amber-50/40 dark:bg-amber-950/20">
                              <FormServico
                                nomeInicial={servico.nome}
                                precoInicial={Number(servico.preco || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                descricaoInicial={servico.descricao}
                                salvando={salvando}
                                onSubmit={(n, p, d) => handleSalvarEdicaoServico(servico.id, n, p, d)}
                                onCancelar={() => setEditando(null)}
                                modoInline
                              />
                            </td>
                          ) : (
                            <>
                              <td className="p-4">
                                <p className="font-extrabold text-gray-900 dark:text-white text-sm sm:text-base">
                                  {servico.nome}
                                </p>
                                {servico.descricao && (
                                  <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-1 line-clamp-2">
                                    {servico.descricao}
                                  </p>
                                )}
                              </td>

                              <td className="p-4">
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100/80 text-emerald-800 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60">
                                  R$ {Number(servico.preco || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
                              </td>

                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setServicoExpandido(servicoExpandido === servico.id ? null : servico.id)}
                                    className={`px-3 py-1.5 text-xs font-extrabold rounded-xl transition-all active:scale-95 cursor-pointer border flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                                      servicoExpandido === servico.id
                                        ? 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-950 dark:text-indigo-300'
                                        : 'bg-indigo-50/80 text-indigo-700 border-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300 hover:bg-indigo-100'
                                    }`}
                                  >
                                    {servicoExpandido === servico.id ? (
                                      <>
                                        <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                                        <span>Ocultar Clientes</span>
                                      </>
                                    ) : (
                                      <>
                                        <Users className="w-3.5 h-3.5 shrink-0" />
                                        <span>Ver Clientes</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditando(servico.id)}
                                    className="px-3 py-1.5 text-xs font-extrabold bg-amber-50/80 text-amber-800 rounded-xl hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900/50 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                                  >
                                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                                    <span>Editar</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setServicoParaDeletar({ id: servico.id, nome: servico.nome })}
                                    className="px-3 py-1.5 text-xs font-extrabold bg-rose-50/80 text-rose-800 rounded-xl hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200/80 dark:border-rose-900/50 transition-all active:scale-95 cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                                    title="Excluir serviço"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                  </button>
                                </div>
                              </td>
                            </>
                          )}
                        </tr>

                        {servicoExpandido === servico.id && editando !== servico.id && (
                          <tr className="bg-slate-50/60 dark:bg-slate-900/50 border-b border-gray-200/60 dark:border-slate-800/60">
                            <td colSpan={3} className="p-0">
                              <div className="p-6 border-l-4 border-indigo-500">
                                <ListaClientesServico
                                  servicoId={servico.id}
                                  servicoNome={servico.nome}
                                  token={token}
                                  BACKEND_URL={BACKEND_URL}
                                  onClose={() => setServicoExpandido(null)}
                                />
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {/* Paginação */}
          {precisaPaginacao && totalPaginas > 0 && (
            <div className="flex flex-col sm:flex-row justify-between items-center p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl bg-white/90 dark:bg-[#0b0f19]/90 shadow-xs gap-4 mt-4">
              <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">
                Mostrando <span className="font-extrabold text-gray-900 dark:text-white">{servicosFiltrados.length === 0 ? 0 : indexInicio + 1}</span> até{' '}
                <span className="font-extrabold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, servicosFiltrados.length)}</span> de{' '}
                <span className="font-extrabold text-gray-900 dark:text-white">{servicosFiltrados.length}</span> pacotes
              </span>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPaginaAtual((prev) => Math.max(prev - 1, 1))}
                  disabled={paginaAtual === 1}
                  className="px-3.5 py-2 rounded-xl border border-gray-200/80 dark:border-slate-800 text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 cursor-pointer text-gray-700 dark:text-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  Anterior
                </button>
                <span className="text-xs font-extrabold text-gray-600 dark:text-gray-400 px-2">
                  {paginaAtual} / {totalPaginas}
                </span>
                <button
                  type="button"
                  onClick={() => setPaginaAtual((prev) => Math.min(prev + 1, totalPaginas))}
                  disabled={paginaAtual === totalPaginas}
                  className="px-3.5 py-2 rounded-xl border border-gray-200/80 dark:border-slate-800 text-xs font-bold hover:bg-gray-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 cursor-pointer text-gray-700 dark:text-gray-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                >
                  Próxima
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
