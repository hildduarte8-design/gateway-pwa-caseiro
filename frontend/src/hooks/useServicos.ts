import { useState, useEffect } from 'react'
import { cacheService } from '../services/cache'
import { apiClient } from '../lib/apiClient'

export interface Servico {
  id: number
  nome: string
  preco: number | string
  descricao?: string
}

interface UseServicosProps {
  token?: string
  BACKEND_URL?: string // 👈 Adicionado para manter compatibilidade com o TabServicos
  onMensagem?: (msg: { tipo: 'sucesso' | 'erro' | 'info'; texto: string }) => void
}

const CHAVE_CACHE = 'admin_servicos_dados'

export function useServicos({ onMensagem }: UseServicosProps = {}) {
  // ... resto do arquivo continua exatamente igual
  const cacheInicial = cacheService.get<Servico[]>(CHAVE_CACHE)

  const [servicos, setServicos] = useState<Servico[]>(
    Array.isArray(cacheInicial) ? cacheInicial : []
  )
  const [carregando, setCarregando] = useState<boolean>(!cacheInicial)
  const [salvando, setSalvando] = useState(false)

  // 1. BUSCAR SERVIÇOS
  const buscarServicos = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const dadosSalvos = cacheService.get<Servico[]>(CHAVE_CACHE)
      if (Array.isArray(dadosSalvos) && dadosSalvos.length > 0) {
        setServicos(dadosSalvos)
        setCarregando(false)
        return
      }
    }

    setCarregando(true)
    try {
      // apiClient.getArray já adiciona o token e garante que retorna um Array!
      const lista = await apiClient.getArray<Servico>('/api/servicos')
      cacheService.set(CHAVE_CACHE, lista, 15)
      setServicos(lista)
    } catch (err: any) {
      if (onMensagem) onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao carregar serviços' })
    } finally {
      setCarregando(false)
    }
  }

  // 2. CRIAR SERVIÇO
  const criarServico = async (nome: string, preco: string, descricao: string) => {
    setSalvando(true)
    try {
      const valorNumerico = parseFloat(preco.replace(/\./g, '').replace(',', '.'))
      await apiClient.post('/api/servicos', { nome, preco: valorNumerico, descricao })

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

  // 3. EDITAR SERVIÇO
  const editarServico = async (id: number, nome: string, preco: string, descricao: string) => {
    setSalvando(true)
    try {
      const valorNumerico = parseFloat(preco.replace(/\./g, '').replace(',', '.'))
      await apiClient.put(`/api/servicos/${id}`, { nome, preco: valorNumerico, descricao })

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

  // 4. DELETAR SERVIÇO
  const deletarServico = async (id: number) => {
    try {
      await apiClient.delete(`/api/servicos/${id}`)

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
