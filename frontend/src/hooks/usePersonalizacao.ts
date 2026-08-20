import { useState, useEffect, useCallback } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'
import { apiClient } from '../lib/apiClient'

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

export function usePersonalizacao(token?: string, _BACKEND_URL?: string) {
  const { mostrarToast } = useToast()

  const cacheInicial = cacheService.get<ConfigPersonalizacao>(CHAVE_CACHE)

  const [config, setConfig] = useState<ConfigPersonalizacao>(cacheInicial || CONFIG_PADRAO)
  const [carregando, setCarregando] = useState<boolean>(!cacheInicial)
  const [salvando, setSalvando] = useState(false)

  // 1. CARREGAR CONFIGURAÇÕES VIA API CLIENT
  const carregarConfiguracoes = useCallback(
    async (forcarAtualizacao = false) => {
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
        const res = await apiClient.get<any>('/api/admin/personalizacao', { token })
        const dados: ConfigPersonalizacao = res?.data || res || CONFIG_PADRAO
        cacheService.set(CHAVE_CACHE, dados, 60)
        setConfig(dados)
      } catch (error) {
        console.error('Erro ao carregar personalização:', error)
        cacheService.set(CHAVE_CACHE, config, 60)
      } finally {
        setCarregando(false)
      }
    },
    [token, config]
  )

  // 2. SALVAR CONFIGURAÇÕES
  const salvarConfiguracoes = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setSalvando(true)

    try {
      await apiClient.put('/api/admin/personalizacao', config, { token })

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
  }, [carregarConfiguracoes])

  return {
    config,
    setConfig,
    carregando,
    salvando,
    carregarConfiguracoes,
    salvarConfiguracoes,
  }
}
