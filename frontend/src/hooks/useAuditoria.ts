import { useState, useEffect, useMemo } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'

export interface LogAuditoria {
  id: number
  acao: string
  detalhes: string
  criadoEm?: string
  criado_em?: string
  usuarioEmail?: string | null
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'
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

export function useAuditoria(token: string) {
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

  const buscarLogsAuditoria = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const logsSalvos = cacheService.get<LogAuditoria[]>(CHAVE_CACHE)
      if (logsSalvos) {
        setLogs(logsSalvos)
        setCarregandoLogs(false)
        return
      }
    }

    setCarregandoLogs(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/logs`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      const data = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(data?.message || data?.error || `Erro do servidor (${res.status})`)
      }

      const lista = data?.data || []
      cacheService.set(CHAVE_CACHE, lista, 15)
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
      const response = await fetch(`${BACKEND_URL}/api/admin/logs/expurgar-agora`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        throw new Error(data?.message || data?.error || 'Erro ao expurgar logs')
      }

      mostrarToast(data?.message || 'Logs expurgados com sucesso!', 'sucesso')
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
  }, [])

  useEffect(() => {
    setPaginaAtual(1)
  }, [filtroBusca, itensPorPagina])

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
