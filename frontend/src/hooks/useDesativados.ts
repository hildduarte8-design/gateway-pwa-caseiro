import { useState, useEffect, useMemo, useCallback } from 'react'
import { cacheService } from '../services/cache'
import { apiClient } from '../lib/apiClient'

export interface ClienteAdmin {
  id: number
  nome: string
  email: string | null
  telefone: string
  servicoContratado: string | null
  deletadoEm?: string | null
  diaVencimento?: number | null
}

interface UseDesativadosProps {
  token?: string
  onMensagem: (msg: { tipo: 'erro' | 'sucesso'; texto: string }) => void
  onUpdateAnalytics: () => void
}

const CHAVE_CACHE = 'admin_clientes_desativados_dados'

export function useDesativados({ token, onMensagem, onUpdateAnalytics }: UseDesativadosProps) {
  const cacheInicial = cacheService.get<ClienteAdmin[]>(CHAVE_CACHE)

  const [clientesDesativados, setClientesDesativados] = useState<ClienteAdmin[]>(
    Array.isArray(cacheInicial) ? cacheInicial : []
  )
  const [carregandoDesativados, setCarregandoDesativados] = useState<boolean>(!cacheInicial)

  // Filtros e Paginacao
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // Modais
  const [clienteParaReativar, setClienteParaReativar] = useState<ClienteAdmin | null>(null)
  const [clienteParaExpurgar, setClienteParaExpurgar] = useState<number | null>(null)

  // 1. BUSCAR CLIENTES DESATIVADOS
  const buscarClientesDesativados = useCallback(
    async (forcarAtualizacao = false) => {
      if (!forcarAtualizacao) {
        const dadosSalvos = cacheService.get<ClienteAdmin[]>(CHAVE_CACHE)
        if (Array.isArray(dadosSalvos) && dadosSalvos.length > 0) {
          setClientesDesativados(dadosSalvos)
          setCarregandoDesativados(false)
          return
        }
      }

      setCarregandoDesativados(true)
      try {
        const lista = await apiClient.getArray<ClienteAdmin>('/api/admin/clientes-desativados', { token })
        cacheService.set(CHAVE_CACHE, lista, 15)
        setClientesDesativados(lista)
      } catch (err) {
        console.error('Erro ao buscar desativados:', err)
      } finally {
        setCarregandoDesativados(false)
      }
    },
    [token]
  )

  const handleReativarSucesso = async () => {
    onMensagem({ tipo: 'sucesso', texto: 'Cliente reativado com sucesso!' })
    cacheService.limpar(CHAVE_CACHE)
    await buscarClientesDesativados(true)
    onUpdateAnalytics()
  }

  const handleExpurgoSucesso = async () => {
    setClienteParaExpurgar(null)
    cacheService.limpar(CHAVE_CACHE)
    await buscarClientesDesativados(true)
    onUpdateAnalytics()
  }

  useEffect(() => {
    buscarClientesDesativados()
  }, [buscarClientesDesativados])

  useEffect(() => {
    setPaginaAtual(1)
  }, [filtroBusca, itensPorPagina])

  const clientesFiltrados = useMemo(() => {
    const lista = Array.isArray(clientesDesativados) ? clientesDesativados : []
    return lista.filter(
      (c) =>
        (c.nome || '').toLowerCase().includes(filtroBusca.toLowerCase()) ||
        (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) ||
        (c.telefone || '').includes(filtroBusca)
    )
  }, [clientesDesativados, filtroBusca])

  const totalPaginas = Math.ceil(clientesFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const clientesPaginados = clientesFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  return {
    clientesDesativados,
    carregandoDesativados,
    filtroBusca,
    setFiltroBusca,
    paginaAtual,
    setPaginaAtual,
    itensPorPagina,
    setItensPorPagina,
    clientesFiltrados,
    clientesPaginados,
    totalPaginas,
    indexInicio,
    clienteParaReativar,
    setClienteParaReativar,
    clienteParaExpurgar,
    setClienteParaExpurgar,
    buscarClientesDesativados,
    handleReativarSucesso,
    handleExpurgoSucesso,
  }
}
