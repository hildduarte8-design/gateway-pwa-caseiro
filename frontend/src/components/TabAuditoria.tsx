import { useState, useEffect } from 'react'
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
const formatarDataHora = (dataString?: string) => {
  if (!dataString) return 'Data não registrada';
  const data = new Date(dataString);
  return data.toLocaleString('pt-BR', { 
    day: '2-digit', 
    month: '2-digit', 
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

export default function TabAuditoria({ token }: TabAuditoriaProps) {
  // Inicializa com o cache existente para renderização instantânea
  const [logs, setLogs] = useState<LogAuditoria[]>(cacheAuditoriaGlobal || [])
  const [carregandoLogs, setCarregandoLogs] = useState<boolean>(!cacheAuditoriaGlobal)
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 10

  // ============ BUSCA DE LOGS ============
  const buscarLogsAuditoria = async (forcarAtualizacao = false) => {
    // Se já temos cache válido e não foi pedido force-refresh, usa o cache local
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
        
        // Atualiza o cache global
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

  // ============ FILTRO E PAGINAÇÃO ============
  const logsFiltrados = logs.filter((log) =>
    log.acao.toLowerCase().includes(filtroBusca.toLowerCase()) ||
    (log.usuarioEmail && log.usuarioEmail.toLowerCase().includes(filtroBusca.toLowerCase())) ||
    log.detalhes.toLowerCase().includes(filtroBusca.toLowerCase())
  )
  const totalPaginas = Math.ceil(logsFiltrados.length / itensPorPagina) || 1
  const logsPaginados = logsFiltrados.slice(
    (paginaAtual - 1) * itensPorPagina,
    paginaAtual * itensPorPagina
  )

  return (
    <div className="mt-4">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
        <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">Histórico de Operações</h3>
        <button 
          onClick={() => buscarLogsAuditoria(true)} 
          className="text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors"
        >
          Atualizar
        </button>
      </div>

      {carregandoLogs ? (
        <p className="text-gray-500">Carregando logs...</p>
      ) : logs.length === 0 ? (
        <EmptyState icone="📜" titulo="Nenhuma atividade" subtitulo="Modificações aparecerão aqui." />
      ) : (
        <>
          {/* ============ BARRA DE BUSCA ============ */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Buscar por ação, usuário ou descrição..."
              className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:border-indigo-500 outline-none transition-all text-gray-900 dark:text-white"
              value={filtroBusca}
              onChange={(e) => {
                setFiltroBusca(e.target.value)
                setPaginaAtual(1)
              }}
            />
          </div>

          {/* ============ LISTAGEM ============ */}
          {logsFiltrados.length === 0 ? (
            <EmptyState icone="🔍" titulo="Nenhum encontrado" subtitulo="Tente outro termo." />
          ) : (
            <>
              <div className="overflow-x-auto border-2 border-gray-100 dark:border-slate-800 rounded-xl">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 border-b">
                      <th className="p-3 font-bold">Data/Hora</th>
                      <th className="p-3 font-bold">Ação</th>
                      <th className="p-3 font-bold">Usuário</th>
                      <th className="p-3 font-bold">Descrição</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y text-gray-700 dark:text-gray-300">
                    {logsPaginados.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                        {/* Data e Hora */}
                        <td className="p-3 text-gray-500 text-xs whitespace-nowrap">
                          {formatarDataHora(log.criado_em || log.criadoEm)}
                        </td>
                        
                        {/* Ação */}
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded text-xs font-bold whitespace-nowrap ${
                            log.detalhes?.includes('criado') || log.detalhes?.includes('CRIAR') ? 'bg-green-100 text-green-800' :
                            log.detalhes?.includes('removido') || log.detalhes?.includes('REMOVER') ? 'bg-red-100 text-red-800' :
                            log.detalhes?.includes('REVELOU_CPF') ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                            log.detalhes?.includes('LIQUIDACAO') ? 'bg-emerald-100 text-emerald-800' :
                            'bg-blue-100 text-blue-800'
                          }`}>
                            {log.detalhes || 'AÇÃO'}
                          </span>
                        </td>
                        
                        {/* Usuário */}
                        <td className="p-3 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                          {log.usuarioEmail || 'SISTEMA'}
                        </td>
                        
                        {/* Descrição */}
                        <td className="p-3 text-xs text-gray-600 dark:text-gray-400">
                          {log.acao}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* ============ PAGINAÇÃO ============ */}
              {totalPaginas > 1 && (
                <div className="flex justify-center gap-3 mt-8">
                  <button 
                    disabled={paginaAtual === 1} 
                    onClick={() => setPaginaAtual((p) => p - 1)} 
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors"
                  >
                    Anterior
                  </button>
                  <span className="text-sm font-bold text-gray-600 flex items-center">
                    Pág {paginaAtual} de {totalPaginas}
                  </span>
                  <button 
                    disabled={paginaAtual === totalPaginas} 
                    onClick={() => setPaginaAtual((p) => p + 1)} 
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors"
                  >
                    Próxima
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}
    </div>
  )
}
