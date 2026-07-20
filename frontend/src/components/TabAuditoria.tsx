import { useState, useEffect } from 'react'
import EmptyState from './EmptyState'

interface LogAuditoria {
  id: number
  acao: string
  detalhes: string
  criadoEm: string
  usuarioEmail: string | null
}

interface TabAuditoriaProps {
  token: string
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function TabAuditoria({ token }: TabAuditoriaProps) {
  const [logs, setLogs] = useState<LogAuditoria[]>([])
  const [carregandoLogs, setCarregandoLogs] = useState(false)
  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 10

  // ============ BUSCA DE LOGS ============
  const buscarLogsAuditoria = async () => {
    setCarregandoLogs(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/logs`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setLogs(data.data || [])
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

  // ============ PAGINAÇÃO ============
  const totalPaginas = Math.ceil(logs.length / itensPorPagina) || 1
  const logsPaginados = logs.slice(
    (paginaAtual - 1) * itensPorPagina,
    paginaAtual * itensPorPagina
  )

  return (
    <div className="mt-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">Histórico de Operações</h3>
        <button 
          onClick={buscarLogsAuditoria} 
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
                    <td className="p-3 text-gray-500 text-xs">
                      {new Date(log.criadoEm).toLocaleString('pt-BR')}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                        log.acao.includes('CRIAR') ? 'bg-green-100 text-green-800' :
                        log.acao.includes('REMOVER') ? 'bg-red-100 text-red-800' :
                        log.acao.includes('LIQUIDACAO') ? 'bg-emerald-100 text-emerald-800' :
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {log.acao}
                      </span>
                    </td>
                    <td className="p-3 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                      {log.usuarioEmail || 'SISTEMA'}
                    </td>
                    <td className="p-3 text-xs text-gray-600 dark:text-gray-400">
                      {log.detalhes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPaginas > 1 && (
            <div className="flex justify-center gap-3 mt-8">
              <button 
                disabled={paginaAtual === 1} 
                onClick={() => setPaginaAtual((p) => p - 1)} 
                className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors"
              >
                Anterior
              </button>
              <span className="text-sm font-bold text-gray-600">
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
    </div>
  )
}
