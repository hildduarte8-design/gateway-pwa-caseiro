import { useState, useEffect } from 'react'
import { cacheService } from '../services/cache'

export interface ClienteVinculado {
  id: number
  nome: string
  telefone: string
  dia_vencimento: number
}

interface UseClientesServicoProps {
  servicoId: number
  token: string
  BACKEND_URL: string
}

export function useClientesServico({ servicoId, token, BACKEND_URL }: UseClientesServicoProps) {
  const CHAVE_CACHE = `servico_clientes_${servicoId}`
  const cacheInicial = cacheService.get<ClienteVinculado[]>(CHAVE_CACHE)

  const [clientes, setClientes] = useState<ClienteVinculado[]>(cacheInicial || [])
  const [carregando, setCarregando] = useState<boolean>(!cacheInicial)
  const [erro, setErro] = useState<string>('')

  const [clienteSelecionado, setClienteSelecionado] = useState<any | null>(null)
  const [loadingId, setLoadingId] = useState<number | null>(null)

  const buscarClientes = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const dadosSalvos = cacheService.get<ClienteVinculado[]>(CHAVE_CACHE)
      if (dadosSalvos) {
        setClientes(dadosSalvos)
        setCarregando(false)
        return
      }
    }

    setCarregando(true)
    setErro('')
    try {
      const response = await fetch(`${BACKEND_URL}/api/servicos/${servicoId}/clientes`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) throw new Error('Falha ao buscar clientes')
      const data = await response.json()
      const lista: ClienteVinculado[] = data.data || []

      cacheService.set(CHAVE_CACHE, lista, 15)
      setClientes(lista)
    } catch (err: any) {
      console.error('Erro ao buscar clientes do serviço:', err)
      setErro('Erro ao carregar clientes deste serviço.')
    } finally {
      setCarregando(false)
    }
  }

  const abrirPerfilCliente = async (clienteId: number) => {
    setLoadingId(clienteId)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()

      const clienteCompleto = data.data?.find((c: any) => c.id === clienteId)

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
  }, [servicoId])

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
