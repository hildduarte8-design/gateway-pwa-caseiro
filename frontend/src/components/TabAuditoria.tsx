import { useState, useEffect, useMemo } from 'react'
import {
  ClipboardList,
  RefreshCw,
  Loader2,
  Eraser,
  CheckCircle2,
  Search,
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

  const [expurgoCarregando, setExpurgoCarregando] = useState(false)
  const [ultimoExpurgo, setUltimoExpurgo] = useState<string | null>(null)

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
      const res = await fetch(`${BACKEND_URL}/api/admin/logs`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (res.ok) {
        const data = await res.json()
        const lista = data.data || []

        cacheAuditoriaGlobal = lista
        setLogs(lista)
      }
    } catch (err) {
      console.error('Erro ao buscar logs:', err)
    } finally {
      setCarregandoLogs(false)
    }
  }

  const handleExpurgarLogsAgora = async () => {
    if (!window.confirm('Tem certeza? Isso vai deletar TODOS os logs com mais de 60 dias (irreversível).')) return
    setExpurgoCarregando(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/logs/expurgar-agora`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const erro = await response.json()
        mostrarToast(erro.message || 'Erro ao expurgar logs', 'erro')
        return
      }
      const resultado = await response.json()
      mostrarToast(resultado.message || 'Logs expurgados com sucesso!', 'sucesso')
      setUltimoExpurgo(new Date().toISOString())
      buscarLogsAuditoria(true)
    } catch (erro: any) {
      mostrarToast(erro.message || 'Erro ao expurgar logs', 'erro')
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
            <ClipboardList className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Auditoria</span>
          </h2>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">
            Acompanhe os logs de segurança e a trilha de atividades do sistema.
          </p>
        </div>

        <button
          type="button"
          onClick={() => buscarLogsAuditoria(true)}
          disabled={carregandoLogs}
          className="flex items-center gap-2 px-3.5 py-2 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-all disabled:opacity-50 cursor-pointer shadow-xs active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 shrink-0"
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

      {/* 2. CARD UTILITÁRIO (LGPD) */}
      <div className="p-5 sm:p-6 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all hover:border-amber-500/30">
        <div>
          <h4 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight">
            <Eraser className="w-5 h-5 text-amber-500 shrink-0" />
            <span>Expurgo de Logs (LGPD C-03)</span>
          </h4>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
            Logs antigos são limpos automaticamente todos os dias às 02:00.
          </p>
          {ultimoExpurgo && (
            <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span>Último expurgo manual: {new Date(ultimoExpurgo).toLocaleString('pt-BR')}</span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={handleExpurgarLogsAgora}
          disabled={expurgoCarregando}
          className="w-full sm:w-auto px-5 py-2.5 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm shadow-orange-600/30 transition-all disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 shrink-0 flex items-center justify-center gap-2"
        >
          {expurgoCarregando ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>Expurgando...</span>
            </>
          ) : (
            <>
              <Eraser className="w-4 h-4 shrink-0" />
              <span>Limpar Logs Agora</span>
            </>
          )}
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
                  <td colSpan={4} className="p-8 text-center text-sm font-medium text-gray-500 dark:text-gray-400">Carregando histórico...</td>
                </tr>
              ) : logsPaginados.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8">
                    <EmptyState
                      icone={filtroBusca ? '🔍' : '📜'}
                      titulo={filtroBusca ? 'Nenhum registro encontrado' : 'Nenhuma atividade'}
                      subtitulo={filtroBusca ? 'Tente outro termo.' : 'As modificações aparecerão aqui.'}
                    />
                  </td>
                </tr>
              ) : (
                logsPaginados.map((log) => (
                  <tr key={log.id} className="border-b border-gray-200/60 dark:border-slate-800/60 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                    <td className="p-4 text-xs sm:text-sm font-semibold text-gray-700 dark:text-gray-300 whitespace-nowrap">
                      {formatarDataHora(log.criado_em || log.criadoEm)}
                    </td>

                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wide border ${
                        log.detalhes?.includes('criado') || log.detalhes?.includes('CRIAR')
                          ? 'bg-emerald-100/80 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60' :
                        log.detalhes?.includes('removido') || log.detalhes?.includes('REMOVER') || log.detalhes?.includes('EXPURGO')
                          ? 'bg-rose-100/80 text-rose-800 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60' :
                        log.detalhes?.includes('REVELOU_CPF')
                          ? 'bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60' :
                        log.detalhes?.includes('LIQUIDACAO')
                          ? 'bg-blue-100/80 text-blue-800 border-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800/60' :
                        'bg-gray-100/80 text-gray-700 border-gray-200/80 dark:bg-slate-800/80 dark:text-gray-300 dark:border-slate-700'
                      }`}>
                        {log.detalhes || 'AÇÃO DO SISTEMA'}
                      </span>
                    </td>

                    <td className="p-4">
                      <span className="text-xs sm:text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                        {log.usuarioEmail || 'SISTEMA'}
                      </span>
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
    </div>
  )
}
