import { useState, useEffect, useRef } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip as RechartsTooltip, CartesianGrid, ResponsiveContainer } from 'recharts'
import { jsPDF } from 'jspdf'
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
      headers: { Authorization: `Bearer ${token}` }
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
    a.download = `relatorio_financeiro_${new Date().toLocaleDateString('pt-BR')}.csv`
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
      doc.text(`${index + 1}. ID: ${t.id} | Cliente: ${t.cliente} | R$ ${t.valor} | Status: ${t.status} | Venc: ${t.vencimento}`, 14, y)
      y += 10
    })

    doc.save(`relatorio_${new Date().toLocaleDateString('pt-BR')}.pdf`)
  }

  const churnExibicao = resumoLocal?.churnRate ?? 0
  const ltvExibicao = resumoLocal?.ltvMedio ?? 0

  return (
    <div className="space-y-6">
      {/* Alerta caso ocorra erro de conexão no Analytics */}
      {erro && (
        <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-amber-800 dark:text-amber-300 text-xs font-medium">
          ⚠️ {erro}
        </div>
      )}

      {/* Cards de Métricas com Tooltips informativos */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Churn Rate */}
        <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-xl">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 font-bold uppercase">Churn Rate</p>
            <Tooltip content="Porcentagem de clientes que cancelaram o serviço no período. Quanto menor, melhor.">
              <span className="cursor-help text-xs bg-indigo-200/60 dark:bg-indigo-800/60 text-indigo-700 dark:text-indigo-300 px-1.5 py-0.5 rounded-full font-bold">?</span>
            </Tooltip>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">(Taxa de Cancelamento)</p>
          <p className="text-2xl font-black text-indigo-600 mt-1">{carregando ? '...' : `${churnExibicao}%`}</p>
        </div>

        {/* LTV Médio */}
        <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-xl">
          <div className="flex items-center justify-between">
            <p className="text-xs text-gray-500 font-bold uppercase">LTV Médio</p>
            <Tooltip content="Valor total estimado que um cliente gera para o negócio durante todo o seu tempo de permanência.">
              <span className="cursor-help text-xs bg-blue-200/60 dark:bg-blue-800/60 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded-full font-bold">?</span>
            </Tooltip>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">(Valor Vitalício)</p>
          <p className="text-2xl font-black text-blue-600 mt-1">{carregando ? '...' : `R$ ${ltvExibicao}`}</p>
        </div>

        {/* Botões de Exportação */}
        <div className="col-span-2 flex items-center justify-end gap-2">
          <button 
            onClick={exportarCSV} 
            className="px-4 py-2 text-sm bg-white dark:bg-slate-700 border border-gray-300 dark:border-slate-600 rounded-lg font-semibold hover:bg-gray-50 dark:hover:bg-slate-600 transition cursor-pointer text-gray-800 dark:text-white"
          >
            Exportar CSV
          </button>
          <button 
            onClick={exportarPDF} 
            className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg font-semibold hover:bg-indigo-700 transition cursor-pointer shadow-sm"
          >
            Exportar PDF
          </button>
        </div>
      </div>

      {/* Gráfico Recharts */}
      <div className="p-6 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm h-80">
        <h3 className="font-bold text-gray-900 dark:text-white mb-4">Projeção de Caixa</h3>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={dadosLocais}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.1} />
            <XAxis dataKey="mes" fontSize={12} />
            <YAxis fontSize={12} />
            <RechartsTooltip 
              contentStyle={{ 
                backgroundColor: '#0f172a', 
                borderColor: '#334155',      
                borderRadius: '8px',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)', 
                padding: '12px'
              }}
              itemStyle={{ 
                color: '#ffffff',            
                fontWeight: '700',
                fontSize: '13px'
              }}
              labelStyle={{ 
                color: '#94a3b8',            
                fontSize: '11px', 
                marginBottom: '4px',
                textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}
              formatter={(value: any) => [`R$ ${Number(value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, 'Valor']}
            />
            <Area type="monotone" dataKey="real" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
            <Area type="monotone" dataKey="projecao" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
