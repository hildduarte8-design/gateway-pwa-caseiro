import { useState, useEffect, useMemo } from 'react'
import {
  ShieldCheck,
  RefreshCw,
  Search,
  Trash2,
  AlertTriangle,
  Loader2,
  X,
  CheckCircle2,
} from 'lucide-react'

interface LogAuditoria {
  id: number
  usuario_email: string
  acao: string
  descricao: string
  criado_em: string
}

interface TabAuditoriaProps {
  token: string
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function TabAuditoria({ token }: TabAuditoriaProps) {
  const [logs, setLogs] = useState<LogAuditoria[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucessoMsg, setSucessoMsg] = useState('')

  // UX: Busca e Paginação
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // Estados do Modal Customizado de Expurgo de Logs
  const [modalExpurgoAberto, setModalExpurgoAberto] = useState(false)
  const [expurgando, setExpurgando] = useState(false)

  const buscarLogs = async () => {
    setCarregando(true)
    setErro('')
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/auditoria`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json().catch(() => null)

      if (!response.ok) {
        const mensagemServidor =
          data?.message || data?.error || `Erro de comunicação com o servidor (Status ${response.status})`
        throw new Error(mensagemServidor)
      }

      const listaLogs = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : []
      setLogs(listaLogs)
    } catch (err: any) {
      setErro(err.message || 'Erro ao carregar registros de auditoria.')
    } fontally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    buscarLogs()
  }, [])

  const handleConfirmarExpurgoLogs = async () => {
    setExpurgando(true)
    setErro('')
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/auditoria/purge`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Erro ao expurgar logs')

      setSucessoMsg(data.message || 'Logs antigos expurgados com sucesso!')
      setModalExpurgoAberto(false)
      buscarLogs()

      setTimeout(() => setSucessoMsg(''), 4000)
    } catch (err: any) {
      setErro(err.message || 'Erro ao expurgar logs')
      setModalExpurgoAberto(false)
    } finally {
      setExpurgando(false)
    }
  }

  const logsFiltrados = useMemo(() => {
    return logs.filter(
      (log) =>
        log.acao.toLowerCase().includes(filtroBusca.toLowerCase()) ||
        log.usuario_email.toLowerCase().includes(filtroBusca.toLowerCase()) ||
        log.descricao.toLowerCase().includes(filtroBusca.toLowerCase())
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
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200/80 dark:border-slate-800/80 pb-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Auditoria e Segurança</span>
          </h2>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-0.5">
            Trilha completa de ações administrativas e eventos do sistema.
          </p>
        </div>

        <button
          type="button"
          onClick={buscarLogs}
          disabled={carregando}
          className="px-4 py-2.5 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-xl text-xs sm:text-sm font-extrabold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all active:scale-95 cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        >
          {carregando ? (
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
          ) : (
            <RefreshCw className="w-4 h-4 shrink-0" />
          )}
          <span>Atualizar</span>
        </button>
      </div>

      {/* Alertas */}
      {sucessoMsg && (
        <div className="p-4 bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/50 rounded-2xl text-emerald-800 dark:text-emerald-300 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xs">
          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          <span>{sucessoMsg}</span>
        </div>
      )}

      {erro && (
        <div className="p-4 bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 rounded-2xl text-rose-800 dark:text-rose-300 text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xs">
          <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* Banner de Expurgo LGPD */}
      <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-5 rounded-2xl border border-amber-200/70 dark:border-amber-900/40 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <h3 className="text-sm sm:text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>Expurgo Manual de Logs (LGPD C-03)</span>
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            Registros com mais de 60 dias são arquivados automaticamente. Você também pode forçar a limpeza manual.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalExpurgoAberto(true)}
          className="w-full sm:w-auto px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 shadow-sm shadow-rose-600/30 cursor-pointer flex items-center justify-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <Trash2 className="w-4 h-4 shrink-0" />
          <span>Limpar Logs Agora</span>
        </button>
      </div>

      {/* Barra de Filtros */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs">
        <div className="w-full sm:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Buscar por ação, e-mail ou descrição..."
            className="w-full pl-9 pr-4 py-2 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
            value={filtroBusca}
            onChange={(e) => setFiltroBusca(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-400 w-full sm:w-auto justify-end">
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
      </div>

      {/* Tabela de Logs */}
      <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-xs">
        {carregando ? (
          <div className="p-12 text-center text-xs sm:text-sm font-medium text-gray-500 flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
            <span>Carregando registros de auditoria...</span>
          </div>
        ) : logsPaginados.length === 0 ? (
          <div className="p-12 text-center text-gray-500 dark:text-gray-400 text-xs sm:text-sm font-medium">
            Nenhum evento registrado no sistema.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-slate-50/60 dark:bg-slate-900/60 border-b border-gray-200/60 dark:border-slate-800/80">
                  <th className="p-4 font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Data / Hora
                  </th>
                  <th className="p-4 font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Tipo de Ação
                  </th>
                  <th className="p-4 font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Usuário
                  </th>
                  <th className="p-4 font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Descrição Detalhada
                  </th>
                </tr>
              </thead>
              <tbody>
                {logsPaginados.map((log) => (
                  <tr
                    key={log.id}
                    className="border-b border-gray-200/60 dark:border-slate-800/60 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="p-4 font-bold text-gray-900 dark:text-white whitespace-nowrap">
                      {new Date(log.criado_em).toLocaleString('pt-BR')}
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-extrabold uppercase bg-indigo-50/80 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800/60">
                        {log.acao}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {log.usuario_email}
                    </td>
                    <td className="p-4 font-medium text-gray-700 dark:text-gray-300">
                      {log.descricao}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Rodapé da Paginação */}
      {logsFiltrados.length > 10 && (
        <div className="flex flex-col sm:flex-row justify-between items-center p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md shadow-xs gap-4">
          <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">
            Mostrando <span className="font-extrabold text-gray-900 dark:text-white">{indexInicio + 1}</span> até{' '}
            <span className="font-extrabold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, logsFiltrados.length)}</span> de{' '}
            <span className="font-extrabold text-gray-900 dark:text-white">{logsFiltrados.length}</span> registros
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

      {/* MODAL GLASSMORPHISM: EXPURGO DE LOGS */}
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
                disabled={expurgando}
                className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmarExpurgoLogs}
                disabled={expurgando}
                className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 shadow-sm shadow-rose-600/30 cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                {expurgando ? (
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
