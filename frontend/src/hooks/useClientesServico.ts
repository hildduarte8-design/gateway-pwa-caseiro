import { useState, useEffect, useCallback } from 'react'
import { cacheService } from '../services/cache'
import { apiClient } from '../lib/apiClient'

export interface ClienteVinculado {
  id: number
  nome: string
  telefone: string
  dia_vencimento: number
}

interface UseClientesServicoProps {
  servicoId: number
  token?: string
  BACKEND_URL?: string
}

export function useClientesServico({ servicoId, token }: UseClientesServicoProps) {
  const CHAVE_CACHE = `servico_clientes_${servicoId}`
  const cacheInicial = cacheService.get<ClienteVinculado[]>(CHAVE_CACHE)

  const [clientes, setClientes] = useState<ClienteVinculado[]>(
    Array.isArray(cacheInicial) ? cacheInicial : []
  )
  const [carregando, setCarregando] = useState<boolean>(!cacheInicial)
  const [erro, setErro] = useState<string>('')

  const [clienteSelecionado, setClienteSelecionado] = useState<any | null>(null)
  const [loadingId, setLoadingId] = useState<number | null>(null)

  // 1. BUSCAR CLIENTES VINCULADOS AO SERVIÇO
  const buscarClientes = useCallback(
    async (forcarAtualizacao = false) => {
      if (!servicoId) return

      if (!forcarAtualizacao) {
        const dadosSalvos = cacheService.get<ClienteVinculado[]>(CHAVE_CACHE)
        if (Array.isArray(dadosSalvos) && dadosSalvos.length > 0) {
          setClientes(dadosSalvos)
          setCarregando(false)
          return
        }
      }

      setCarregando(true)
      setErro('')
      try {
        const lista = await apiClient.getArray<ClienteVinculado>(
          `/api/servicos/${servicoId}/clientes`,
          { token }
        )

        cacheService.set(CHAVE_CACHE, lista, 15)
        setClientes(lista)
      } catch (err: any) {
        console.error('Erro ao buscar clientes do serviço:', err)
        setErro('Erro ao carregar clientes deste serviço.')
      } finally {
        setCarregando(false)
      }
    },
    [servicoId, token, CHAVE_CACHE]
  )

  // 2. BUSCAR DADOS COMPLETOS DO CLIENTE PARA O PERFIL
  const abrirPerfilCliente = async (clienteId: number) => {
    setLoadingId(clienteId)
    try {
      const listaGeral = await apiClient.getArray<any>('/api/admin/clientes', { token })
      const clienteCompleto = listaGeral.find((c: any) => c.id === clienteId)

      if (clienteCompleto) {
        setClienteSelecionado(clienteCompleto)
      } else {
        alert('Cliente não encontrado na base de dados geral.')
      }
    } catch (err) {
      alert('Erro ao tentar buscar os dados completos do cliente.')
    } finally {
      setLoadingId(null)
    }
  }

  useEffect(() => {
    buscarClientes()
  }, [buscarClientes])

  return {
    clientes,
    carregando,
    erro,
    clienteSelecionado,
    setClienteSelecionado,
    loadingId,
    buscarClientes,
    abrirPerfilCliente,
  }
}
