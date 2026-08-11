import { useState, useEffect, useMemo } from 'react'
import EmptyState from './EmptyState'

interface LogAuditoria {
  id: number
  acao: string
  detalhes: string
  criadoEm?: string      // Padrão frontend (camelCase)
  criado_em?: string      // Padrão banco de dados (snake_case)
  usuarioEmail?: string | null
}

interface TabAuditoriaProps {
  token: string
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

// ============================================================
// ⚡ CACHE GLOBAL PARA AUDITORIA
// ============================================================
let cacheAuditoriaGlobal: LogAuditoria[] | null = null

// Função para formatar a data e hora de forma elegante
const formatarDataHora = (dataString?: string) => {import { useState, useEffect, useMemo } from 'react'
import EmptyState from './EmptyState'
import { useToast } from '../contexts/ToastContext'

interface LogAuditoria {
  id: number
  acao: string
  detalhes: string
  criadoEm?: string      // Padrão frontend (camelCase)
  criado_em?: string      // Padrão banco de dados (snake_case)
  usuarioEmail?: string | null
}

interface TabAuditoriaProps {
  token: string
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

// ============================================================
// ⚡ CACHE GLOBAL PARA AUDITORIA
// ============================================================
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
    second: '2-digit'
  })
}

export default function TabAuditoria({ token }: TabAuditoriaProps) {
  const { mostrarToast } = useToast()

  const [logs, setLogs] = useState<LogAuditoria[]>(cacheAuditoriaGlobal || [])
  const [carregandoLogs, setCarregandoLogs] = useState<boolean>(!cacheAuditoriaGlobal)
  
  // Expurgo LGPD
  const [expurgoCarregando, setExpurgoCarregando] = useState(false)
  const [ultimoExpurgo, setUltimoExpurgo] = useState<string | null>(null)

  // Filtros e Paginação
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // ============ BUSCA DE LOGS ============
  const buscarLogsAuditoria = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao && cacheAuditoriaGlobal) {
      setLogs(cacheAuditoriaGlobal)
      setCarregandoLogs(false)
      return
    }

    setCarregandoLogs(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/logs`, {
        headers: { Authorization: `Bearer ${token}` }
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

  // ============ EXPURGO DE LOGS (LGPD) ============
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
      mostrarToast(resultado.message || `✅ Logs expurgados com sucesso!`, 'sucesso')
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

  // ============ FILTRO E PAGINAÇÃO MEMOIZADA ============
  const logsFiltrados = useMemo(() => {
    return logs.filter((log) =>
      log.acao.toLowerCase().includes(filtroBusca.toLowerCase()) ||
      (log.usuarioEmail && log.usuarioEmail.toLowerCase().includes(filtroBusca.toLowerCase())) ||
      (log.detalhes && log.detalhes.toLowerCase().includes(filtroBusca.toLowerCase()))
    )
  }, [logs, filtroBusca])

  const totalPaginas = Math.ceil(logsFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const logsPaginados = logsFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  useEffect(() => { setPaginaAtual(1) }, [filtroBusca, itensPorPagina])

  return (
    <div className="space-y-6">
      {/* 1. TOPO DA PÁGINA (Título Principal + Ação de Atualizar) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200/80 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
            📋 Auditoria
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Acompanhe os logs de segurança e a trilha de atividades do sistema.
          </p>
        </div>

        <button 
          onClick={() => buscarLogsAuditoria(true)} 
          disabled={carregandoLogs} 
          className="flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm disabled:opacity-50 cursor-pointer shrink-0"
        >
          {carregandoLogs ? '⏳ Carregando...' : '🔄 Atualizar'}
        </button>
      </div>

      {/* 2. CARD UTILITÁRIO (Expurgo de Logs LGPD) */}
      <div className="p-4 bg-white dark:bg-slate-800/80 border border-gray-200/60 dark:border-slate-700/50 rounded-2xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h4 className="text-sm font-bold text-gray-800 dark:text-gray-200 flex items-center gap-2">
            🧹 Expurgo de Logs (LGPD C-03)
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
            Logs antigos são limpos automaticamente todos os dias às 02:00.
          </p>
          {ultimoExpurgo && (
            <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1">
              ✅ Último expurgo manual: {new Date(ultimoExpurgo).toLocaleString('pt-BR')}
            </p>
          )}
        </div>
        <button 
          onClick={handleExpurgarLogsAgora} 
          disabled={expurgoCarregando} 
          className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-semibold text-xs transition-colors disabled:opacity-50 cursor-pointer shadow-sm shrink-0"
        >
          {expurgoCarregando ? '⏳ Expurgando...' : '🧹 Limpar Logs Agora'}
        </button>
      </div>

      {/* 3. BARRA DE FERRAMENTAS (Busca + Mostrar) */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-800 p-4 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm">
        <div className="w-full sm:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-gray-400">🔍</span>
          </div>
          <input
            type="text"
            placeholder="Buscar por ação, usuário ou descrição..."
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
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* 4. TABELA DE AUDITORIA */}
      <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-700">
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Data / Hora</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Tipo de Ação</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Usuário</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Descrição Detalhada</th>
              </tr>
            </thead>
            <tbody>
              {carregandoLogs ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-gray-500">Carregando histórico...</td>
                </tr>
              ) : logsPaginados.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8">
                    <EmptyState 
                      icone={filtroBusca ? "🔍" : "📜"} 
                      titulo={filtroBusca ? "Nenhum registro encontrado" : "Nenhuma atividade"} 
                      subtitulo={filtroBusca ? "Tente outro termo." : "As modificações aparecerão aqui."} 
                    />
                  </td>
                </tr>
              ) : (
                logsPaginados.map((log) => (
                  <tr key={log.id} className="border-b border-gray-200 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors group">
                    <td className="p-4 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                      {formatarDataHora(log.criado_em || log.criadoEm)}
                    </td>
                    
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide border ${
                        log.detalhes?.includes('criado') || log.detalhes?.includes('CRIAR') 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50' :
                        log.detalhes?.includes('removido') || log.detalhes?.includes('REMOVER') || log.detalhes?.includes('EXPURGO') 
                          ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800/50' :
                        log.detalhes?.includes('REVELOU_CPF') 
                          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50' :
                        log.detalhes?.includes('LIQUIDACAO') 
                          ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800/50' :
                        'bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:border-slate-600'
                      }`}>
                        {log.detalhes || 'AÇÃO DO SISTEMA'}
                      </span>
                    </td>
                    
                    <td className="p-4">
                      <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                        {log.usuarioEmail || 'SISTEMA'}
                      </span>
                    </td>
                    
                    <td className="p-4 text-sm text-gray-700 dark:text-gray-300">
                      {log.acao}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação */}
        {totalPaginas > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 gap-4">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Mostrando <span className="font-bold text-gray-900 dark:text-white">{logsFiltrados.length === 0 ? 0 : indexInicio + 1}</span> até <span className="font-bold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, logsFiltrados.length)}</span> de <span className="font-bold text-gray-900 dark:text-white">{logsFiltrados.length}</span> registros
            </span>
            
            <div className="flex items-center gap-2">
              <button onClick={() => setPaginaAtual(prev => Math.max(prev - 1, 1))} disabled={paginaAtual === 1} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm cursor-pointer">
                Anterior
              </button>
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400 px-2">
                Página {paginaAtual} de {totalPaginas}
              </span>
              <button onClick={() => setPaginaAtual(prev => Math.min(prev + 1, totalPaginas))} disabled={paginaAtual === totalPaginas} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm cursor-pointer">
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

export default function TabAuditoria({ token }: TabAuditoriaProps) {
  const [logs, setLogs] = useState<LogAuditoria[]>(cacheAuditoriaGlobal || [])
  const [carregandoLogs, setCarregandoLogs] = useState<boolean>(!cacheAuditoriaGlobal)
  
  // Filtros e Paginação
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // ============ BUSCA DE LOGS ============
  const buscarLogsAuditoria = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao && cacheAuditoriaGlobal) {
      setLogs(cacheAuditoriaGlobal)
      setCarregandoLogs(false)
      return
    }

    setCarregandoLogs(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/logs`, {
        headers: { Authorization: `Bearer ${token}` }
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

  useEffect(() => {
    buscarLogsAuditoria()
  }, [])

  // ============ FILTRO E PAGINAÇÃO MEMOIZADA ============
  const logsFiltrados = useMemo(() => {
    return logs.filter((log) =>
      log.acao.toLowerCase().includes(filtroBusca.toLowerCase()) ||
      (log.usuarioEmail && log.usuarioEmail.toLowerCase().includes(filtroBusca.toLowerCase())) ||
      (log.detalhes && log.detalhes.toLowerCase().includes(filtroBusca.toLowerCase()))
    )
  }, [logs, filtroBusca])

  const totalPaginas = Math.ceil(logsFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const logsPaginados = logsFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  useEffect(() => { setPaginaAtual(1) }, [filtroBusca, itensPorPagina])

  return (
    <div className="space-y-6">
      {/* 📋 Título Principal da Tela (Padrão Imperial) */}
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
          📋 Auditoria
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Acompanhe os logs de segurança e a trilha de atividades do sistema.
        </p>
      </div>

      {/* Subcabeçalho da Seção de Histórico */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            📜 Histórico de Operações
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Trilha de auditoria com todas as ações realizadas no sistema.
          </p>
        </div>
        
        <button 
          onClick={() => buscarLogsAuditoria(true)} 
          disabled={carregandoLogs} 
          className="flex items-center gap-2 px-3.5 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
        >
          {carregandoLogs ? '⏳...' : '🔄 Atualizar'}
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
            placeholder="Buscar por ação, usuário ou descrição..."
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
            className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg p-1.5 focus:ring-indigo-500 outline-none cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      </div>

      {/* Tabela Padrão Ouro */}
      <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-700">
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Data / Hora</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Tipo de Ação</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Usuário</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Descrição Detalhada</th>
              </tr>
            </thead>
            <tbody>
              {carregandoLogs ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-gray-500">Carregando histórico...</td>
                </tr>
              ) : logsPaginados.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8">
                    <EmptyState icone={filtroBusca ? "🔍" : "📜"} titulo={filtroBusca ? "Nenhum registro encontrado" : "Nenhuma atividade"} subtitulo={filtroBusca ? "Tente outro termo." : "As modificações aparecerão aqui."} />
                  </td>
                </tr>
              ) : (
                logsPaginados.map((log) => (
                  <tr key={log.id} className="border-b border-gray-200 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors group">
                    
                    {/* Coluna Data / Hora */}
                    <td className="p-4 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                      {formatarDataHora(log.criado_em || log.criadoEm)}
                    </td>
                    
                    {/* Coluna Ação (Badge) */}
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide border ${
                        log.detalhes?.includes('criado') || log.detalhes?.includes('CRIAR') 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50' :
                        log.detalhes?.includes('removido') || log.detalhes?.includes('REMOVER') || log.detalhes?.includes('EXPURGO') 
                          ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800/50' :
                        log.detalhes?.includes('REVELOU_CPF') 
                          ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50' :
                        log.detalhes?.includes('LIQUIDACAO') 
                          ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400 dark:border-blue-800/50' :
                        'bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:border-slate-600'
                      }`}>
                        {log.detalhes || 'AÇÃO DO SISTEMA'}
                      </span>
                    </td>
                    
                    {/* Coluna Usuário */}
                    <td className="p-4">
                      <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                        {log.usuarioEmail || 'SISTEMA'}
                      </span>
                    </td>
                    
                    {/* Coluna Descrição */}
                    <td className="p-4 text-sm text-gray-700 dark:text-gray-300">
                      {log.acao}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Rodapé da Paginação */}
        {totalPaginas > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 gap-4">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Mostrando <span className="font-bold text-gray-900 dark:text-white">{logsFiltrados.length === 0 ? 0 : indexInicio + 1}</span> até <span className="font-bold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, logsFiltrados.length)}</span> de <span className="font-bold text-gray-900 dark:text-white">{logsFiltrados.length}</span> registros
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
      </div>
    </div>
  )
}
