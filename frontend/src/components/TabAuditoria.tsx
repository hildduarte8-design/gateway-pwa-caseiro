import { useState, useEffect, useMemo } from 'react'
import {
  ShieldCheck,
  RefreshCw,
  Search,
  Trash2,
  AlertTriangle,
  Loader2,
  X,
  Eraser,
  CheckCircle2,
} from 'lucide-react'
import EmptyState from './EmptyState'
import { useToast } from '../contexts/ToastContext'

interface LogAuditoria {
  id: number
  acao: string
  detalhes: string
  criadoEm?: string
  criado_em?: string
  usuarioEmail?: string | null
}

interface TabAuditoriaProps {
  token: string
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

let cacheAuditoriaGlobal: LogAuditoria[] | null = null

const formatarDataHora = (dataString?: string) => {
  if (!dataString) return 'Data não registrada'
  const data = new Date(dataString)
  return data.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export default function TabAuditoria({ token }: TabAuditoriaProps) {
  const { mostrarToast } = useToast()

  const [logs, setLogs] = useState<LogAuditoria[]>(cacheAuditoriaGlobal || [])
  const [carregandoLogs, setCarregandoLogs] = useState<boolean>(!cacheAuditoriaGlobal)
  
  const [ultimoExpurgo, setUltimoExpurgo] = useState<string | null>(null)

  // Estados do Modal Customizado de Expurgo
  const [modalExpurgoAberto, setModalExpurgoAberto] = useState(false)
  const [expurgoCarregando, setExpurgoCarregando] = useState(false)

  // Paginação e Filtros
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  const buscarLogsAuditoria = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao && cacheAuditoriaGlobal) {
      setLogs(cacheAuditoriaGlobal)
      setCarregandoLogs(false)
      return
    }

    setCarregandoLogs(true)
    try {
      // 🔧 Rota original restaurada
      const res = await fetch(`${BACKEND_URL}/api/admin/logs`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      
      const data = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(data?.message || data?.error || `Erro do servidor (${res.status})`)
      }

      const lista = data?.data || []
      cacheAuditoriaGlobal = lista
      setLogs(lista)
    } catch (err: any) {
      console.error('Erro ao buscar logs:', err)
      mostrarToast(err.message || 'Erro ao carregar registros de auditoria.', 'erro')
    } finally {
      setCarregandoLogs(false)
    }
  }

  const handleConfirmarExpurgoLogs = async () => {
    setExpurgoCarregando(true)
    try {
      // 🔧 Rota e Método originais restaurados
      const response = await fetch(`${BACKEND_URL}/api/admin/logs/expurgar-agora`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json', 
          Authorization: `Bearer ${token}` 
        },
      })
      
      const data = await response.json().catch(() => null)
      
      if (!response.ok) {
        throw new Error(data?.message || data?.error || 'Erro ao expurgar logs')
      }
      
      mostrarToast(data?.message || 'Logs expurgados com sucesso!', 'sucesso')
      setUltimoExpurgo(new Date().toISOString())
      setModalExpurgoAberto(false)
      buscarLogsAuditoria(true)
    } catch (erro: any) {
      mostrarToast(erro.message || 'Erro ao expurgar logs', 'erro')
      setModalExpurgoAberto(false)
    } finally {
      setExpurgoCarregando(false)
    }
  }

  useEffect(() => {
    buscarLogsAuditoria()
  }, [])

  const logsFiltrados = useMemo(() => {
    return logs.filter(
      (log) =>
        log.acao.toLowerCase().includes(filtroBusca.toLowerCase()) ||
        (log.usuarioEmail && log.usuarioEmail.toLowerCase().includes(filtroBusca.toLowerCase())) ||
        (log.detalhes && log.detalhes.toLowerCase().includes(filtroBusca.toLowerCase()))
    )
  }, [logs, filtroBusca])

  const totalPaginas = Math.ceil(logsFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const logsPaginados = logsFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  useEffect(() => {
    setPaginaAtual(1)
  }, [filtroBusca, itensPorPagina])

  return (
    <div className="space-y-6">
      {/* 1. TOPO DA PÁGINA */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200/60 dark:border-slate-800/80 pb-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Auditoria e Segurança</span>
          </h2>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">
            Acompanhe os logs de segurança e a trilha de atividades do sistema.
          </p>
        </div>

        <button
          type="button"
          onClick={() => buscarLogsAuditoria(true)}
          disabled={carregandoLogs}
          className="flex items-center gap-2 px-4 py-2.5 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-xl text-xs sm:text-sm font-extrabold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50 cursor-pointer shadow-xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shrink-0"
        >
          {carregandoLogs ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
              <span>Carregando...</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>Atualizar</span>
            </>
          )}
        </button>
      </div>

      {/* 2. CARD UTILITÁRIO (LGPD) - Estilo Glassmorphism */}
      <div className="p-5 sm:p-6 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-amber-200/70 dark:border-amber-900/40 rounded-2xl shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all hover:border-amber-500/30">
        <div>
          <h4 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight">
            <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
            <span>Expurgo Manual de Logs (LGPD C-03)</span>
          </h4>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
            Logs antigos são limpos automaticamente todos os dias às 02:00. Você também pode forçar a limpeza manual.
          </p>
          {ultimoExpurgo && (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Último expurgo manual: {new Date(ultimoExpurgo).toLocaleString('pt-BR')}</span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => setModalExpurgoAberto(true)}
          className="w-full sm:w-auto px-5 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs sm:text-sm font-extrabold rounded-xl shadow-sm shadow-rose-600/30 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 shrink-0 flex items-center justify-center gap-2"
        >
          <Eraser className="w-4 h-4 shrink-0" />
          <span>Limpar Logs Agora</span>
        </button>
      </div>

      {/* 3. BARRA DE FERRAMENTAS */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs">
        <div className="w-full sm:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Buscar por ação, usuário ou descrição..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
            value={filtroBusca}
            onChange={(e) => setFiltroBusca(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-600 dark:text-gray-400 w-full sm:w-auto justify-end">
          <span>Mostrar:</span>
          <select
            value={itensPorPagina}
            onChange={(e) => setItensPorPagina(Number(e.target.value))}
            className="bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer text-gray-900 dark:text-white font-bold"
          >
            <option value={10}>10</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* 4. TABELA DE AUDITORIA */}
      <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/60 dark:bg-slate-900/60 border-b border-gray-200/60 dark:border-slate-800/80">
                <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Data / Hora</th>
                <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Tipo de Ação</th>
                <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Usuário</th>
                <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Descrição Detalhada</th>
              </tr>
            </thead>
            <tbody>
              {carregandoLogs ? (
                <tr>
                  <td colSpan={4} className="p-12 text-center text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">
                    <div className="flex items-center justify-center gap-2">
                      <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
                      <span>Carregando histórico...</span>
                    </div>
                  </td>
                </tr>
              ) : logsPaginados.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8">
                    <EmptyState
                      icone={filtroBusca ? <Search className="w-10 h-10 text-gray-400 mx-auto" /> : <ShieldCheck className="w-10 h-10 text-gray-400 mx-auto" />}
                      titulo={filtroBusca ? 'Nenhum registro encontrado' : 'Nenhuma atividade'}
                      subtitulo={filtroBusca ? 'Tente outro termo de busca.' : 'As modificações do sistema aparecerão aqui.'}
                    />
                  </td>
                </tr>
              ) : (
                logsPaginados.map((log) => (
                  <tr key={log.id} className="border-b border-gray-200/60 dark:border-slate-800/60 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="p-4 text-xs sm:text-sm font-bold text-gray-900 dark:text-white whitespace-nowrap">
                      {formatarDataHora(log.criado_em || log.criadoEm)}
                    </td>

                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-extrabold uppercase tracking-wide border ${
                        log.detalhes?.includes('criado') || log.detalhes?.includes('CRIAR')
                          ? 'bg-emerald-100/80 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60' :
                        log.detalhes?.includes('removido') || log.detalhes?.includes('REMOVER') || log.detalhes?.includes('EXPURGO')
                          ? 'bg-rose-100/80 text-rose-800 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60' :
                        log.detalhes?.includes('REVELOU_CPF')
                          ? 'bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60' :
                        log.detalhes?.includes('LIQUIDACAO')
                          ? 'bg-blue-100/80 text-blue-800 border-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60' :
                        'bg-indigo-50/80 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60'
                      }`}>
                        {log.detalhes || 'AÇÃO DO SISTEMA'}
                      </span>
                    </td>

                    <td className="p-4 text-xs sm:text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                      {log.usuarioEmail || 'SISTEMA'}
                    </td>

                    <td className="p-4 text-xs sm:text-sm font-medium text-gray-700 dark:text-gray-300">
                      {log.acao}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPaginas > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-200/60 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 gap-4">
            <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 text-center sm:text-left">
              Mostrando <span className="font-extrabold text-gray-900 dark:text-white">{logsFiltrados.length === 0 ? 0 : indexInicio + 1}</span> até <span className="font-extrabold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, logsFiltrados.length)}</span> de <span className="font-extrabold text-gray-900 dark:text-white">{logsFiltrados.length}</span> registros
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
      </div>

      {/* ============================================================ */}
      {/* 🚀 MODAL CUSTOMIZADO GLASSMORPHISM: EXPURGO DE LOGS          */}
      {/* ============================================================ */}
      {modalExpurgoAberto && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4 transition-all">
          <div className="bg-white/90 dark:bg-[#0b0f19]/90 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/60 dark:border-slate-800/80 max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800/80 pb-3">
              <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
                <span>Confirmar Expurgo de Logs</span>
              </h3>
              <button
                type="button"
                onClick={() => setModalExpurgoAberto(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">
                Esta ação vai apagar permanentemente todos os registros de auditoria com mais de <strong className="text-gray-900 dark:text-white">60 dias de antiguidade</strong>.
              </p>

              <div className="bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-3.5">
                <p className="text-xs font-bold text-rose-800 dark:text-rose-300 leading-relaxed">
                  ⚠️ <strong>Ação Irreversível:</strong> Os eventos de segurança deletados não poderão ser recuperados posteriormente.
                </p>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2 border-t border-gray-100 dark:border-slate-800/80">
              <button
                type="button"
                onClick={() => setModalExpurgoAberto(false)}
                disabled={expurgoCarregando}
                className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarExpurgoLogs}
                disabled={expurgoCarregando}
                className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 shadow-sm shadow-rose-600/30 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                {expurgoCarregando ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Limpando...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4 shrink-0" />
                    <span>Confirmar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
