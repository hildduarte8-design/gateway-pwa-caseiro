import { useState, useEffect, useCallback } from 'react'
import { converterValorParaBackend } from '../utils/formatters'

export interface Servico {
  id: number
  nome: string
  preco: number
  descricao?: string
  ativo: boolean
  criado_em: string
}

interface UseServicosProps {
  token: string
  BACKEND_URL: string
  onMensagem: (msg: any) => void
}

let cacheServicosGlobal: Servico[] | null = null

export function useServicos({ token, BACKEND_URL, onMensagem }: UseServicosProps) {
  const [servicos, setServicos] = useState<Servico[]>(cacheServicosGlobal || [])
  const [carregando, setCarregando] = useState<boolean>(!cacheServicosGlobal)
  const [salvando, setSalvando] = useState<boolean>(false)

  const buscarServicos = useCallback(
    async (forcarAtualizacao = false) => {
      if (!forcarAtualizacao && cacheServicosGlobal) {
        setServicos(cacheServicosGlobal)
        setCarregando(false)
        return
      }

      setCarregando(true)
      try {
        const response = await fetch(`${BACKEND_URL}/api/servicos`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!response.ok) throw new Error('Erro ao buscar serviços')
        const data = await response.json()

        cacheServicosGlobal = data.data || []
        setServicos(cacheServicosGlobal!)
      } catch (err: any) {
        onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao buscar serviços' })
      } finally {
        setCarregando(false)
      }
    },
    [BACKEND_URL, token, onMensagem]
  )

  useEffect(() => {
    buscarServicos()
  }, [buscarServicos])

  const criarServico = async (nome: string, precoFormatted: string, descricao: string) => {
    setSalvando(true)
    try {
      const precoNumerico = Number(converterValorParaBackend(precoFormatted))
      if (precoNumerico < 15) {
        onMensagem({ tipo: 'erro', texto: 'O preço mínimo para recorrência no Asaas é R$ 15,00.' })
        return false
      }

      const response = await fetch(`${BACKEND_URL}/api/servicos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          nome,
          preco: precoNumerico,
          descricao: descricao || null,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.erro || 'Erro ao criar serviço')
      }

      const data = await response.json()
      const novaLista = [data.data, ...servicos]

      cacheServicosGlobal = novaLista
      setServicos(novaLista)
      onMensagem({ tipo: 'sucesso', texto: `Serviço "${data.data.nome}" criado com sucesso!` })
      return true
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message })
      return false
    } finally {
      setSalvando(false)
    }
  }

  const editarServico = async (id: number, nome: string, precoFormatted: string, descricao: string) => {
    setSalvando(true)
    try {
      const precoNumerico = Number(converterValorParaBackend(precoFormatted))
      if (precoNumerico < 15) {
        onMensagem({ tipo: 'erro', texto: 'O preço mínimo para recorrência no Asaas é R$ 15,00.' })
        return false
      }

      const response = await fetch(`${BACKEND_URL}/api/servicos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          nome,
          preco: precoNumerico,
          descricao: descricao || null,
          ativo: true,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.erro || 'Erro ao editar serviço')
      }

      const data = await response.json()
      const novaLista = servicos.map((s) => (s.id === id ? data.data : s))

      cacheServicosGlobal = novaLista
      setServicos(novaLista)
      onMensagem({ tipo: 'sucesso', texto: 'Serviço atualizado!' })
      return true
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message })
      return false
    } finally {
      setSalvando(false)
    }
  }

  const deletarServico = async (id: number, nome: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir permanentemente o serviço "${nome}"?`)) return
    try {
      const response = await fetch(`${BACKEND_URL}/api/servicos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.erro || 'Erro ao deletar serviço')

      const novaLista = servicos.filter((s) => s.id !== id)
      cacheServicosGlobal = novaLista
      setServicos(novaLista)
      onMensagem({ tipo: 'sucesso', texto: 'Serviço deletado com sucesso!' })
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message })
    }
  }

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
