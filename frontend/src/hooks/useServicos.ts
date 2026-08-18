import { useState, useEffect } from 'react'
import { cacheService } from '../services/cache'

export interface Servico {
  id: number
  nome: string
  preco: number | string
  descricao?: string
}

interface UseServicosProps {
  token: string
  BACKEND_URL: string
  onMensagem?: (msg: any) => void
}

const CHAVE_CACHE = 'admin_servicos_dados'

export function useServicos({ token, BACKEND_URL, onMensagem }: UseServicosProps) {
  const cacheInicial = cacheService.get<Servico[]>(CHAVE_CACHE)

  const [servicos, setServicos] = useState<Servico[]>(cacheInicial || [])
  const [carregando, setCarregando] = useState<boolean>(!cacheInicial)
  const [salvando, setSalvando] = useState(false)

  const buscarServicos = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const dadosSalvos = cacheService.get<Servico[]>(CHAVE_CACHE)
      if (dadosSalvos) {
        setServicos(dadosSalvos)
        setCarregando(false)
        return
      }
    }

    setCarregando(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/servicos`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(data?.message || data?.error || 'Erro ao carregar serviços')
      }

      const lista = data?.data || data || []
      cacheService.set(CHAVE_CACHE, lista, 15)
      setServicos(lista)
    } catch (err: any) {
      console.error('Erro ao buscar serviços:', err)
      if (onMensagem) onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao carregar serviços' })
    } finally {
      setCarregando(false)
    }
  }

  const criarServico = async (nome: string, preco: string, descricao: string) => {
    setSalvando(true)
    try {
      const valorNumerico = parseFloat(preco.replace(/\./g, '').replace(',', '.'))
      const res = await fetch(`${BACKEND_URL}/api/admin/servicos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nome, preco: valorNumerico, descricao }),
      })
      const data = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(data?.message || data?.error || 'Erro ao criar serviço')
      }

      if (onMensagem) onMensagem({ tipo: 'sucesso', texto: 'Serviço criado com sucesso!' })
      cacheService.limpar(CHAVE_CACHE)
      await buscarServicos(true)
      return true
    } catch (err: any) {
      if (onMensagem) onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao criar serviço' })
      return false
    } finally {
      setSalvando(false)
    }
  }

  const editarServico = async (id: number, nome: string, preco: string, descricao: string) => {
    setSalvando(true)
    try {
      const valorNumerico = parseFloat(preco.replace(/\./g, '').replace(',', '.'))
      const res = await fetch(`${BACKEND_URL}/api/admin/servicos/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ nome, preco: valorNumerico, descricao }),
      })
      const data = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(data?.message || data?.error || 'Erro ao editar serviço')
      }

      if (onMensagem) onMensagem({ tipo: 'sucesso', texto: 'Serviço atualizado com sucesso!' })
      cacheService.limpar(CHAVE_CACHE)
      await buscarServicos(true)
      return true
    } catch (err: any) {
      if (onMensagem) onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao editar serviço' })
      return false
    } finally {
      setSalvando(false)
    }
  }

  const deletarServico = async (id: number) => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/servicos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json().catch(() => null)

      if (!res.ok) {
        throw new Error(data?.message || data?.error || 'Erro ao deletar serviço')
      }

      if (onMensagem) onMensagem({ tipo: 'sucesso', texto: 'Serviço removido com sucesso!' })
      cacheService.limpar(CHAVE_CACHE)
      await buscarServicos(true)
      return true
    } catch (err: any) {
      if (onMensagem) onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao deletar serviço' })
      return false
    }
  }

  useEffect(() => {
    buscarServicos()
  }, [])

  return {
    servicos,
    carregando,
    salvando,
    buscarServicos,
    criarServico,
    editarServico,
    deletarServico,
  }
}
