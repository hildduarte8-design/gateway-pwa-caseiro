import { useState, useEffect } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'

export interface ConfigPersonalizacao {
  nomeEmpresa: string
  cnpj: string
  telefone: string
  corPrimaria: string
  logoUrl: string
}

const CONFIG_PADRAO: ConfigPersonalizacao = {
  nomeEmpresa: 'Gateway Imperial',
  cnpj: '00.000.000/0001-00',
  telefone: '(33) 99999-9999',
  corPrimaria: '#4f46e5',
  logoUrl: '',
}

const CHAVE_CACHE = 'admin_personalizacao_dados'

export function usePersonalizacao(token?: string, BACKEND_URL?: string) {
  const { mostrarToast } = useToast()

  const cacheInicial = cacheService.get<ConfigPersonalizacao>(CHAVE_CACHE)

  const [config, setConfig] = useState<ConfigPersonalizacao>(cacheInicial || CONFIG_PADRAO)
  const [carregando, setCarregando] = useState<boolean>(!cacheInicial)
  const [salvando, setSalvando] = useState(false)

  const carregarConfiguracoes = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const dadosSalvos = cacheService.get<ConfigPersonalizacao>(CHAVE_CACHE)
      if (dadosSalvos) {
        setConfig(dadosSalvos)
        setCarregando(false)
        return
      }
    }

    setCarregando(true)
    try {
      if (token && BACKEND_URL) {
        const res = await fetch(`${BACKEND_URL}/api/admin/personalizacao`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.ok) {
          const data = await res.json()
          const dados: ConfigPersonalizacao = data.data || data || CONFIG_PADRAO
          cacheService.set(CHAVE_CACHE, dados, 60)
          setConfig(dados)
        } else {
          cacheService.set(CHAVE_CACHE, config, 60)
        }
      } else {
        cacheService.set(CHAVE_CACHE, config, 60)
      }
    } catch (error) {
      console.error('Erro ao carregar personalização:', error)
    } finally {
      setCarregando(false)
    }
  }

  const salvarConfiguracoes = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSalvando(true)

    try {
      if (token && BACKEND_URL) {
        const res = await fetch(`${BACKEND_URL}/api/admin/personalizacao`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(config),
        })

        if (!res.ok) {
          const erro = await res.json().catch(() => null)
          throw new Error(erro?.message || 'Erro ao salvar no servidor')
        }
      }

      cacheService.set(CHAVE_CACHE, config, 60)
      mostrarToast('Configurações de personalização salvas com sucesso!', 'sucesso')
      return true
    } catch (error: any) {
      mostrarToast(error?.message || 'Erro ao salvar alterações', 'erro')
      return false
    } finally {
      setSalvando(false)
    }
  }

  useEffect(() => {
    carregarConfiguracoes()
  }, [])

  return {
    config,
    setConfig,
    carregando,
    salvando,
    carregarConfiguracoes,
    salvarConfiguracoes,
  }
}
