import { useState, useEffect, useRef } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid, ResponsiveContainer } from 'recharts'
import { jsPDF } from 'jspdf'
import {
  LineChart,
  FileSpreadsheet,
  FileText,
  AlertTriangle,
  HelpCircle,
  TrendingUp,
} from 'lucide-react'
import { Tooltip } from './Tooltip'

interface TabAnalyticsProps {
  token?: string
  dadosGrafico?: any[]
  resumo?: {
    churnRate?: number
    ltvMedio?: number
    [key: string]: any
  }
  transacoes?: any[]
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export function TabAnalytics({ token, dadosGrafico = [], resumo = {}, transacoes = [] }: TabAnalyticsProps) {
  const [dadosLocais, setDadosLocais] = useState<any[]>(dadosGrafico)
  const [resumoLocal, setResumoLocal] = useState<any>(resumo)
  const [transacoesLocais, setTransacoesLocais] = useState<any[]>(transacoes)

  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const jaBuscouRef = useRef(false)

  // Atualiza estados locais se as props mudarem
  useEffect(() => {
    if (dadosGrafico.length > 0) setDadosLocais(dadosGrafico)
    if (Object.keys(resumo).length > 0) setResumoLocal(resumo)
    if (transacoes.length > 0) setTransacoesLocais(transacoes)
  }, [dadosGrafico, resumo, transacoes])

  // Busca interna de salvaguarda caso o token seja fornecido e não haja props
  useEffect(() => {
    if (!token || jaBuscouRef.current || dadosGrafico.length > 0) return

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
          setResumoLocal(data.data)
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

  // Exportação PDF com jsPDF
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

  const churnExibicao = resumoLocal?.churnRate ?? 0
  const ltvExibicao = resumoLocal?.ltvMedio ?? 0

  return (
    <div className="space-y-6">
      {/* 1. TOPO DA PÁGINA */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <LineChart className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Analytics & Desempenho</span>
          </h2>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
            Acompanhe as métricas de retenção, valor vitalício dos clientes e projeções de caixa.
          </p>
        </div>

        {/* Botões de Ação na Direita */}
        <div className="flex items-center gap-2 w-full sm:w-auto justify-end shrink-0">
          <button
            type="button"
            onClick={exportarCSV}
            className="flex-1 sm:flex-none px-3.5 py-2.5 text-xs sm:text-sm font-bold bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-all active:scale-95 cursor-pointer text-gray-700 dark:text-gray-200 shadow-xs flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Exportar CSV</span>
          </button>
          <button
            type="button"
            onClick={exportarPDF}
            className="flex-1 sm:flex-none px-3.5 py-2.5 text-xs sm:text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all active:scale-95 cursor-pointer shadow-sm shadow-indigo-600/30 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      {/* Alerta de erro de conexão */}
      {erro && (
        <div className="p-4 bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-900/50 rounded-2xl text-amber-800 dark:text-amber-300 text-xs sm:text-sm font-bold shadow-xs flex items-center gap-2.5">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* 2. CARDS DE MÉTRICAS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Churn Rate */}
        <div className="p-5 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs hover:border-indigo-500/30 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                Churn Rate
              </p>
              <Tooltip content="Porcentagem de clientes que cancelaram o serviço no período. Quanto menor, melhor.">
                <span className="cursor-help text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  <HelpCircle className="w-4 h-4 shrink-0" />
                </span>
              </Tooltip>
            </div>
            <p className="text-[11px] font-medium text-gray-400 dark:text-gray-500 mt-0.5">
              (Taxa de Cancelamento)
            </p>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400 tracking-tight mt-3">
            {carregando ? '...' : `${churnExibicao}%`}
          </p>
        </div>

        {/* LTV Médio */}
        <div className="p-5 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs hover:border-blue-500/30 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                LTV Médio
              </p>
              <Tooltip content="Valor total estimado que um cliente gera para o negócio durante todo o seu tempo de permanência.">
                <span className="cursor-help text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors">
                  <HelpCircle className="w-4 h-4 shrink-0" />
                </span>
              </Tooltip>
            </div>
            <p className="text-[11px] font-medium text-gray-400 dark:text-gray-500 mt-0.5">
              (Valor Vitalício por Cliente)
            </p>
          </div>
          <p className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400 tracking-tight mt-3">
            {carregando ? '...' : `R$ ${ltvExibicao}`}
          </p>
        </div>
      </div>

      {/* 3. GRÁFICO RECHARTS DE PROJEÇÃO */}
      <div className="p-5 sm:p-6 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-extrabold text-gray-900 dark:text-white text-sm sm:text-base tracking-tight">
            Projeção de Caixa
          </h3>
          <span className="text-xs font-extrabold px-2.5 py-1 bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 rounded-full flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Real vs Projeção</span>
          </span>
        </div>

        <div className="h-80 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dadosLocais}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="mes" fontSize={12} stroke="#94a3b8" />
              <YAxis fontSize={12} stroke="#94a3b8" />
              <RechartsTooltip
                contentStyle={{
                  backgroundColor: '#0b0f19',
                  borderColor: '#1e293b',
                  borderRadius: '16px',
                  boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.4)',
                  padding: '12px 16px',
                }}
                itemStyle={{
                  color: '#ffffff',
                  fontWeight: '800',
                  fontSize: '13px',
                }}
                labelStyle={{
                  color: '#94a3b8',
                  fontSize: '11px',
                  marginBottom: '4px',
                  fontWeight: '700',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em',
                }}
                formatter={(value: any) => [
                  `R$ ${Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
                  'Valor',
                ]}
              />
              <Area
                type="monotone"
                dataKey="real"
                stroke="#6366f1"
                fill="#6366f1"
                fillOpacity={0.25}
                name="Realizado"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="projecao"
                stroke="#10b981"
                fill="#10b981"
                fillOpacity={0.25}
                name="Projeção"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
