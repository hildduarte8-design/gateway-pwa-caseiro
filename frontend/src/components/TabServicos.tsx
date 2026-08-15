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
import { formatarValor, converterValorParaBackend } from '../utils/formatters'
import { ListaClientesServico } from './ListaClientesServico'
import EmptyState from './EmptyState'

interface Servico {
  id: number
  nome: string
  preco: number
  descricao?: string
  ativo: boolean
  criado_em: string
}

interface TabServicosProps {
  token: string
  onMensagem: (msg: any) => void
  BACKEND_URL: string
}

// ============================================================
// ⚡ CACHE GLOBAL PARA SERVIÇOS
// ============================================================
let cacheServicosGlobal: Servico[] | null = null

export const TabServicos: React.FC<TabServicosProps> = ({ token, onMensagem, BACKEND_URL }) => {
  const [servicos, setServicos] = useState<Servico[]>(cacheServicosGlobal || [])
  const [carregando, setCarregando] = useState<boolean>(!cacheServicosGlobal)

  // UX Inteligente: Filtros e Paginação
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // Estados de UI
  const [mostrarFormNovoServico, setMostrarFormNovoServico] = useState(false)
  const [editando, setEditando] = useState<number | null>(null)
  const [servicoExpandido, setServicoExpandido] = useState<number | null>(null)
  const [salvando, setSalvando] = useState(false)

  const [formServico, setFormServico] = useState({
    nome: '',
    preco: '',
    descricao: '',
  })

  const buscarServicos = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao && cacheServicosGlobal) {
      setServicos(cacheServicosGlobal)
      setCarregando(false)
      return
    }

    setCarregando(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/servicos`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error('Erro ao buscar serviços')
      const data = await response.json()

      cacheServicosGlobal = data.data || []
      setServicos(cacheServicosGlobal!)
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao buscar serviços' })
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    buscarServicos()
  }, [])

  const handleCriarServico = async (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    try {
      const precoNumerico = Number(converterValorParaBackend(formServico.preco))
      if (precoNumerico < 15) {
        onMensagem({ tipo: 'erro', texto: 'O preço mínimo para recorrência no Asaas é R$ 15,00.' })
        return
      }

      const response = await fetch(`${BACKEND_URL}/api/servicos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          nome: formServico.nome,
          preco: precoNumerico,
          descricao: formServico.descricao || null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.erro || 'Erro ao criar serviço')
      }

      const data = await response.json()
      const novaLista = [data.data, ...servicos]

      cacheServicosGlobal = novaLista
      setServicos(novaLista)

      setFormServico({ nome: '', preco: '', descricao: '' })
      setMostrarFormNovoServico(false)
      onMensagem({ tipo: 'sucesso', texto: `Serviço "${data.data.nome}" criado com sucesso!` })
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvando(false)
    }
  }

  const handleEditarServico = async (id: number) => {
    setSalvando(true)
    try {
      const precoNumerico = Number(converterValorParaBackend(formServico.preco))
      if (precoNumerico < 15) {
        onMensagem({ tipo: 'erro', texto: 'O preço mínimo para recorrência no Asaas é R$ 15,00.' })
        return
      }

      const response = await fetch(`${BACKEND_URL}/api/servicos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          nome: formServico.nome,
          preco: precoNumerico,
          descricao: formServico.descricao || null,
          ativo: true,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.erro || 'Erro ao editar serviço')
      }

      const data = await response.json()
      const novaLista = servicos.map((s) => (s.id === id ? data.data : s))

      cacheServicosGlobal = novaLista
      setServicos(novaLista)

      setEditando(null)
      setFormServico({ nome: '', preco: '', descricao: '' })
      onMensagem({ tipo: 'sucesso', texto: `Serviço atualizado!` })
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message })
    } finally {
      setSalvando(false)
    }
  }

  const handleDeletarServico = async (id: number, nome: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir permanentemente o serviço "${nome}"?`)) return
    try {
      const response = await fetch(`${BACKEND_URL}/api/servicos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.erro || 'Erro ao deletar serviço')

      const novaLista = servicos.filter((s) => s.id !== id)

      cacheServicosGlobal = novaLista
      setServicos(novaLista)
      onMensagem({ tipo: 'sucesso', texto: 'Serviço deletado com sucesso!' })
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message })
    }
  }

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

  // Helper para preparar o campo de texto do preço na edição
  const iniciarEdicao = (servico: Servico) => {
    setEditando(servico.id)
    const precoFormatado = Number(servico.preco || 0).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    setFormServico({
      nome: servico.nome,
      preco: precoFormatado,
      descricao: servico.descricao || '',
    })
  }

  return (
    <div className="space-y-6">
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
            className="px-3.5 py-2.5 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all active:scale-95 cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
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

      {/* Formulário de Criação (Card Destacado) */}
      {mostrarFormNovoServico && (
        <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-indigo-200/70 dark:border-indigo-900/50 rounded-2xl p-5 sm:p-6 shadow-xs transition-all">
          <form onSubmit={handleCriarServico} className="space-y-4">
            <h4 className="text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight">
              <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Criar Novo Serviço</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Nome do Plano
                </label>
                <input
                  type="text"
                  required
                  value={formServico.nome}
                  onChange={(e) => setFormServico({ ...formServico, nome: e.target.value })}
                  placeholder="Ex: Internet 500MB"
                  className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Valor Mensal (Mínimo R$ 15,00)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={formServico.preco}
                  onChange={(e) => setFormServico({ ...formServico, preco: formatarValor(e.target.value) })}
                  placeholder="R$ 0,00"
                  className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-extrabold focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-indigo-600 dark:text-indigo-400"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                Descrição Comercial (Opcional)
              </label>
              <textarea
                value={formServico.descricao}
                onChange={(e) => setFormServico({ ...formServico, descricao: e.target.value })}
                placeholder="Detalhes do que está incluso neste pacote..."
                className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
                rows={2}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setMostrarFormNovoServico(false)
                  setFormServico({ nome: '', preco: '', descricao: '' })
                }}
                className="px-4 py-2.5 rounded-xl font-bold text-xs bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvando}
                className="px-4 py-2.5 rounded-xl font-bold text-xs text-white bg-indigo-600 hover:bg-indigo-700 transition-all active:scale-95 shadow-sm shadow-indigo-600/30 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {salvando ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <span>Confirmar Criação</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Barra de Ferramentas (Toolbar) */}
      {!mostrarFormNovoServico && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs">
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

      {/* 📱 TABELA MUTANTE: CARDS NO MOBILE / TABELA NO DESKTOP */}
      {!mostrarFormNovoServico && (
        <div>
          {carregando ? (
            <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-12 rounded-2xl text-center text-xs sm:text-sm font-medium text-gray-500 border border-gray-200/60 dark:border-slate-800/80 shadow-xs">
              Carregando serviços...
            </div>
          ) : servicosPaginados.length === 0 ? (
            <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-12 rounded-2xl text-center border border-gray-200/60 dark:border-slate-800/80 shadow-xs">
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
              {/* VISÃO MOBILE: Cards Empilhados Padronizados */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {servicosPaginados.map((servico) => (
                  <div
                    key={servico.id}
                    className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-4 sm:p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 flex flex-col gap-3"
                  >
                    {editando === servico.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault()
                          handleEditarServico(servico.id)
                        }}
                        className="flex flex-col gap-3"
                      >
                        <input
                          required
                          value={formServico.nome}
                          onChange={(e) => setFormServico({ ...formServico, nome: e.target.value })}
                          placeholder="Nome do Serviço"
                          className="w-full px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-medium dark:bg-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        />
                        <input
                          required
                          inputMode="numeric"
                          value={formServico.preco}
                          onChange={(e) => setFormServico({ ...formServico, preco: formatarValor(e.target.value) })}
                          placeholder="R$ 0,00"
                          className="w-full px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs dark:bg-slate-900 dark:text-white font-extrabold text-amber-600 dark:text-amber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        />
                        <textarea
                          value={formServico.descricao}
                          onChange={(e) => setFormServico({ ...formServico, descricao: e.target.value })}
                          placeholder="Descrição (Opcional)"
                          className="w-full px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs font-medium dark:bg-slate-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                          rows={2}
                        />
                        <div className="flex gap-2 pt-1">
                          <button
                            type="submit"
                            disabled={salvando}
                            className="flex-1 bg-amber-500 hover:bg-amber-600 active:scale-95 text-white text-xs font-bold px-3 py-2 rounded-xl transition-all shadow-xs cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                          >
                            {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : 'Salvar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditando(null)}
                            className="flex-1 bg-gray-200 dark:bg-slate-800 active:scale-95 text-gray-700 dark:text-gray-300 text-xs font-bold px-3 py-2 rounded-xl hover:bg-gray-300 dark:hover:bg-slate-700 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                          >
                            Cancelar
                          </button>
                        </div>
                      </form>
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

                        {/* Botões de Ação Mobile */}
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
                            onClick={() => iniciarEdicao(servico)}
                            className="py-2 px-2 bg-amber-50/80 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 rounded-xl text-xs font-bold hover:bg-amber-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                          >
                            <Pencil className="w-3.5 h-3.5 shrink-0" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletarServico(servico.id, servico.nome)}
                            className="py-2 px-2 bg-rose-50/80 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 rounded-xl text-xs font-bold hover:bg-rose-100 transition-all active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Excluir</span>
                          </button>
                        </div>

                        {/* Expansão mobile para lista de clientes */}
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

              {/* VISÃO DESKTOP: Tabela Clássica Limpa */}
              <div className="hidden md:block bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-xs">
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
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault()
                                  handleEditarServico(servico.id)
                                }}
                                className="flex flex-col gap-3"
                              >
                                <div className="flex flex-col xl:flex-row gap-3">
                                  <input
                                    required
                                    value={formServico.nome}
                                    onChange={(e) => setFormServico({ ...formServico, nome: e.target.value })}
                                    placeholder="Nome do Serviço"
                                    className="flex-1 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs dark:bg-slate-900 dark:text-white font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                  />
                                  <input
                                    required
                                    inputMode="numeric"
                                    value={formServico.preco}
                                    onChange={(e) => setFormServico({ ...formServico, preco: formatarValor(e.target.value) })}
                                    placeholder="R$ 0,00"
                                    className="w-full xl:w-40 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs dark:bg-slate-900 dark:text-white font-extrabold text-amber-600 dark:text-amber-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                  />
                                  <input
                                    value={formServico.descricao}
                                    onChange={(e) => setFormServico({ ...formServico, descricao: e.target.value })}
                                    placeholder="Descrição (Opcional)"
                                    className="flex-1 px-3.5 py-2 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs dark:bg-slate-900 dark:text-white font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                  />

                                  <div className="flex gap-2 shrink-0">
                                    <button
                                      type="submit"
                                      disabled={salvando}
                                      className="bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                                    >
                                      {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" /> : 'Salvar'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditando(null)}
                                      className="bg-gray-200 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-slate-700 text-xs font-bold px-4 py-2 rounded-xl transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                                    >
                                      Cancelar
                                    </button>
                                  </div>
                                </div>
                              </form>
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
                                    onClick={() => iniciarEdicao(servico)}
                                    className="px-3 py-1.5 text-xs font-extrabold bg-amber-50/80 text-amber-800 rounded-xl hover:bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200/80 dark:border-amber-900/50 transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                                  >
                                    <Pencil className="w-3.5 h-3.5 shrink-0" />
                                    <span>Editar</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeletarServico(servico.id, servico.nome)}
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

          {/* Rodapé da Paginação */}
          {precisaPaginacao && totalPaginas > 0 && (
            <div className="flex flex-col sm:flex-row justify-between items-center p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md shadow-xs gap-4 mt-4">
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
