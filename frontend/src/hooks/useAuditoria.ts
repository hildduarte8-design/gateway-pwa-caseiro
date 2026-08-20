import { useState, useEffect, useMemo, useCallback } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'
import { apiClient } from '../lib/apiClient'

export interface LogAuditoria {
  id: number
  acao: string
  detalhes: string
  criadoEm?: string
  criado_em?: string
  usuarioEmail?: string | null
}

const CHAVE_CACHE = 'admin_auditoria_logs'

export const formatarDataHora = (dataString?: string) => {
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

export function useAuditoria(token?: string) {
  const { mostrarToast } = useToast()

  const [logs, setLogs] = useState<LogAuditoria[]>(
    () => cacheService.get<LogAuditoria[]>(CHAVE_CACHE) || []
  )
  const [carregandoLogs, setCarregandoLogs] = useState<boolean>(
    !cacheService.get(CHAVE_CACHE)
  )

  const [ultimoExpurgo, setUltimoExpurgo] = useState<string | null>(null)
  const [modalExpurgoAberto, setModalExpurgoAberto] = useState(false)
  const [expurgoCarregando, setExpurgoCarregando] = useState(false)

  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // 1. BUSCAR LOGS
  const buscarLogsAuditoria = useCallback(async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const logsSalvos = cacheService.get<LogAuditoria[]>(CHAVE_CACHE)
      if (Array.isArray(logsSalvos) && logsSalvos.length > 0) {
        setLogs(logsSalvos)
        setCarregandoLogs(false)
        return
      }
    }

    setCarregandoLogs(true)
    try {
      // apiClient.getArray já insere o token e assegura o retorno de um Array
      const lista = await apiClient.getArray<LogAuditoria>('/api/admin/logs', { token })
      cacheService.set(CHAVE_CACHE, lista, 15)
      setLogs(lista)
    } catch (err: any) {
      console.error('Erro ao buscar logs:', err)
      mostrarToast(err.message || 'Erro ao carregar registros de auditoria.', 'erro')
    } finally {
      setCarregandoLogs(false)
    }
  }, [token, mostrarToast])

  // 2. EXPURGAR LOGS
  const handleConfirmarExpurgoLogs = async () => {
    setExpurgoCarregando(true)
    try {
      const res = await apiClient.post('/api/admin/logs/expurgar-agora', undefined, { token })

      mostrarToast(res?.message || 'Logs expurgados com sucesso!', 'sucesso')
      setUltimoExpurgo(new Date().toISOString())
      setModalExpurgoAberto(false)

      cacheService.limpar(CHAVE_CACHE)
      await buscarLogsAuditoria(true)
    } catch (erro: any) {
      mostrarToast(erro.message || 'Erro ao expurgar logs', 'erro')
      setModalExpurgoAberto(false)
    } finally {
      setExpurgoCarregando(false)
    }
  }

  useEffect(() => {
    buscarLogsAuditoria()
  }, [buscarLogsAuditoria])

  useEffect(() => {
    setPaginaAtual(1)
  }, [filtroBusca, itensPorPagina])

  const logsFiltrados = useMemo(() => {
    const lista = Array.isArray(logs) ? logs : []
    return lista.filter(
      (log) =>
        (log.acao || '').toLowerCase().includes(filtroBusca.toLowerCase()) ||
        (log.usuarioEmail && log.usuarioEmail.toLowerCase().includes(filtroBusca.toLowerCase())) ||
        (log.detalhes && log.detalhes.toLowerCase().includes(filtroBusca.toLowerCase()))
    )
  }, [logs, filtroBusca])

  const totalPaginas = Math.ceil(logsFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const logsPaginados = logsFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  return {
    logsPaginados,
    logsFiltrados,
    carregandoLogs,
    ultimoExpurgo,
    modalExpurgoAberto,
    setModalExpurgoAberto,
    expurgoCarregando,
    filtroBusca,
    setFiltroBusca,
    paginaAtual,
    setPaginaAtual,
    itensPorPagina,
    setItensPorPagina,
    totalPaginas,
    indexInicio,
    buscarLogsAuditoria,
    handleConfirmarExpurgoLogs,
  }
}
