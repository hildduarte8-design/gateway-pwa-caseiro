import { useState, useEffect, useRef } from 'react'
import { jsPDF } from 'jspdf'
import { cacheService } from '../services/cache'

export interface AnalyticsResumo {
  churnRate?: number
  ltvMedio?: number
  [key: string]: any
}

export interface AnalyticsCacheData {
  dadosGrafico: any[]
  resumo: AnalyticsResumo
  transacoes: any[]
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'
const CHAVE_CACHE = 'admin_analytics_dados'

interface UseAnalyticsProps {
  token?: string
  dadosGrafico?: any[]
  resumo?: AnalyticsResumo
  transacoes?: any[]
}

export function useAnalytics({
  token,
  dadosGrafico = [],
  resumo = {},
  transacoes = [],
}: UseAnalyticsProps) {
  const cacheInicial = cacheService.get<AnalyticsCacheData>(CHAVE_CACHE)

  const [dadosLocais, setDadosLocais] = useState<any[]>(
    dadosGrafico.length > 0 ? dadosGrafico : cacheInicial?.dadosGrafico || []
  )
  const [resumoLocal, setResumoLocal] = useState<AnalyticsResumo>(
    Object.keys(resumo).length > 0 ? resumo : cacheInicial?.resumo || {}
  )
  const [transacoesLocais, setTransacoesLocais] = useState<any[]>(
    transacoes.length > 0 ? transacoes : cacheInicial?.transacoes || []
  )

  const [carregando, setCarregando] = useState<boolean>(
    !cacheInicial && dadosGrafico.length === 0 && Boolean(token)
  )
  const [erro, setErro] = useState<string | null>(null)
  const jaBuscouRef = useRef(false)

  // Atualiza estados locais e mantém a memória sincronizada se as props mudarem
  useEffect(() => {
    let alterou = false
    const novoEstado: AnalyticsCacheData = {
      dadosGrafico: dadosLocais,
      resumo: resumoLocal,
      transacoes: transacoesLocais,
    }

    if (dadosGrafico.length > 0) {
      setDadosLocais(dadosGrafico)
      novoEstado.dadosGrafico = dadosGrafico
      alterou = true
    }
    if (Object.keys(resumo).length > 0) {
      setResumoLocal(resumo)
      novoEstado.resumo = resumo
      alterou = true
    }
    if (transacoes.length > 0) {
      setTransacoesLocais(transacoes)
      novoEstado.transacoes = transacoes
      alterou = true
    }

    if (alterou) {
      cacheService.set(CHAVE_CACHE, novoEstado, 15)
    }
  }, [dadosGrafico, resumo, transacoes])

  // Busca interna de salvaguarda com verificação de cache
  useEffect(() => {
    if (!token || jaBuscouRef.current || dadosGrafico.length > 0) return

    const dadosSalvos = cacheService.get<AnalyticsCacheData>(CHAVE_CACHE)
    if (dadosSalvos) {
      setDadosLocais(dadosSalvos.dadosGrafico || [])
      setResumoLocal(dadosSalvos.resumo || {})
      setTransacoesLocais(dadosSalvos.transacoes || [])
      setCarregando(false)
      return
    }

    jaBuscouRef.current = true
    setCarregando(true)

    fetch(`${BACKEND_URL}/api/admin/analytics`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`Status ${res.status}`)
        return res.json()
      })
      .then((data) => {
        if (data.data) {
          const resumoApi = data.data.resumo || data.data
          const dadosGraficoApi = data.data.dadosGrafico || []
          const transacoesApi = data.data.transacoes || []

          setResumoLocal(resumoApi)
          setDadosLocais(dadosGraficoApi)
          setTransacoesLocais(transacoesApi)

          cacheService.set(
            CHAVE_CACHE,
            {
              resumo: resumoApi,
              dadosGrafico: dadosGraficoApi,
              transacoes: transacoesApi,
            },
            15
          )
        }
      })
      .catch(() => {
        setErro('Dados de analytics temporariamente indisponíveis.')
      })
      .finally(() => {
        setCarregando(false)
      })
  }, [token, dadosGrafico.length])

  // Exportação CSV
  const exportarCSV = () => {
    const cabecalho = ['ID', 'Cliente', 'Valor', 'Status', 'Vencimento']
    const linhas = transacoesLocais.map((t) => [t.id, t.cliente, t.valor, t.status, t.vencimento])
    const csvContent = [cabecalho, ...linhas].map((e) => e.join(',')).join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio_analytics_${new Date().toLocaleDateString('pt-BR')}.csv`
    a.click()
  }

  // Exportação PDF
  const exportarPDF = () => {
    const doc = new jsPDF()

    doc.setFontSize(16)
    doc.text('Relatório Financeiro e Analytics', 14, 20)

    doc.setFontSize(11)
    doc.text(`Taxa de Churn: ${resumoLocal?.churnRate ?? 0}%`, 14, 30)
    doc.text(`LTV Médio: R$ ${resumoLocal?.ltvMedio ?? 0}`, 14, 38)

    doc.setFontSize(13)
    doc.text('Transações Recentes:', 14, 50)

    let y = 60
    doc.setFontSize(10)
    transacoesLocais.forEach((t, index) => {
      if (y > 270) {
        doc.addPage()
        y = 20
      }
      doc.text(
        `${index + 1}. ID: ${t.id} | Cliente: ${t.cliente} | R$ ${t.valor} | Status: ${t.status} | Venc: ${t.vencimento}`,
        14,
        y
      )
      y += 10
    })

    doc.save(`relatorio_analytics_${new Date().toLocaleDateString('pt-BR')}.pdf`)
  }

  return {
    dadosLocais,
    resumoLocal,
    carregando,
    erro,
    exportarCSV,
    exportarPDF,
  }
}
