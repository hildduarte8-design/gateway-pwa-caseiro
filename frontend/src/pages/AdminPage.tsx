import { Link } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Header from '../components/Header'
import ClientesPage from './ClientesPage'
import TabAuditoria from '../components/TabAuditoria'
import { TabServicos } from '../components/TabServicos'
import { TabFinanceiro } from '../components/TabFinanceiro'
import { useToast } from '../contexts/ToastContext'

interface AnalyticsStats {
  totalEmitido?: number
  totalRecebido?: number
  percentualRecebido?: number
  taxaInadimplencia?: number
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function AdminPage() {
  const { mostrarToast } = useToast()

  const [stats, setStats] = useState<AnalyticsStats>({
    totalEmitido: 0,
    totalRecebido: 0,
    percentualRecebido: 0,
    taxaInadimplencia: 0
  })
  const [carregandoAnalytics, setCarregandoAnalytics] = useState(false)

  const token = localStorage.getItem('token')

  const buscarAnalytics = async () => {
    if (carregandoAnalytics) return
    setCarregandoAnalytics(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        setStats(data.data || {
          totalEmitido: 0, totalRecebido: 0, percentualRecebido: 0, taxaInadimplencia: 0
        })
      }
    } catch (err) {
      console.error('Erro ao buscar analytics:', err)
    } finally {
      setCarregandoAnalytics(false)
    }
  }

  useEffect(() => {
    buscarAnalytics()
  }, [])

  return (
    <div>
      <Header />
      <div className="bg-white dark:bg-slate-900 rounded-lg p-4 md:p-8 m-2 md:m-6 shadow-sm border border-gray-100 dark:border-slate-800 transition-colors">
        
        {/* ============ ROTEADOR INTERNO DO ADMIN ============ */}
        <Routes>
          {/* VISÃO GERAL (DASHBOARD) */}
          <Route path="dashboard" element={
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 dark:border-slate-800 pb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                    <span>📊</span> Visão Geral
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Acompanhe o desempenho financeiro e acesse as principais ferramentas do sistema.
                  </p>
                </div>
                <span className="text-xs font-semibold px-3 py-1 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-full border border-indigo-100 dark:border-indigo-900/50 self-start sm:self-auto">
                  Mês Atual
                </span>
              </div>

              <div className="p-5 md:p-6 bg-slate-50/60 dark:bg-slate-800/30 border border-gray-100 dark:border-slate-800/80 rounded-2xl shadow-sm">
                <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-4">
                  Indicadores de Arrecadação
                </h3>
                
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div className="bg-white dark:bg-slate-800/80 p-4 rounded-xl shadow-xs border border-gray-100 dark:border-slate-700/50 relative overflow-hidden group hover:border-indigo-200 transition-all">
                    <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Faturamento Emitido</p>
                    <p className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                      R$ {(stats.totalEmitido || 0).toFixed(2).replace('.', ',')}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-800/80 p-4 rounded-xl shadow-xs border border-gray-100 dark:border-slate-700/50 relative overflow-hidden group hover:border-emerald-200 transition-all">
                    <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500"></div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Total Recebido</p>
                    <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                      R$ {(stats.totalRecebido || 0).toFixed(2).replace('.', ',')}
                    </p>
                  </div>

                  <div className="bg-white dark:bg-slate-800/80 p-4 rounded-xl shadow-xs border border-gray-100 dark:border-slate-700/50 relative overflow-hidden group hover:border-red-200 transition-all">
                    <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mb-1">Taxa de Inadimplência</p>
                    <p className="text-2xl font-black text-red-600 dark:text-red-400 tracking-tight">
                      {Number(stats.taxaInadimplencia || 0).toFixed(1)}%
                    </p>
                  </div>
                </div>

                <div className="bg-white dark:bg-slate-800/50 p-4 rounded-xl border border-gray-100 dark:border-slate-700/50">
                  <div className="flex justify-between items-center text-xs font-bold text-gray-600 dark:text-gray-300 mb-2">
                    <span>Progresso de Arrecadação Geral</span>
                    <span className="text-indigo-600 dark:text-indigo-400 font-extrabold">
                      {(stats.percentualRecebido || 0).toFixed(0)}% recebido
                    </span>
                  </div>
                  <div className="w-full h-3 bg-gray-100 dark:bg-slate-700/70 rounded-full overflow-hidden p-0.5">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-700 shadow-xs" 
                      style={{ width: `${stats.percentualRecebido || 0}%` }} 
                    />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-3">
                  Ações Rápidas
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Link
                    to="/admin/clientes"
                    className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 rounded-xl hover:border-indigo-500/30 hover:bg-indigo-50/30 dark:hover:bg-slate-800 transition-all group shadow-xs"
                  >
                    <div className="w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                      👥
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800 dark:text-white">Gerenciar Clientes</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Ativos, desativados e cadastros</p>
                    </div>
                  </Link>

                  <Link
                    to="/admin/servicos"
                    className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 rounded-xl hover:border-indigo-500/30 hover:bg-indigo-50/30 dark:hover:bg-slate-800 transition-all group shadow-xs"
                  >
                    <div className="w-10 h-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                      ⚙️
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800 dark:text-white">Configurar Serviços</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Planos e valores do sistema</p>
                    </div>
                  </Link>

                  <Link
                    to="/admin/financeiro"
                    className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 rounded-xl hover:border-indigo-500/30 hover:bg-indigo-50/30 dark:hover:bg-slate-800 transition-all group shadow-xs"
                  >
                    <div className="w-10 h-10 rounded-lg bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
                      💰
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800 dark:text-white">Painel Financeiro</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Faturas e relatórios fiscais</p>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          } />

          {/* ROTA PRINCIPAL DE CLIENTES */}
          <Route path="clientes/*" element={<ClientesPage token={token || ''} />} />
          
          <Route path="servicos" element={<TabServicos token={token || ''} onMensagem={(msg) => mostrarToast(msg.texto, msg.tipo)} BACKEND_URL={BACKEND_URL} />} />
          
          <Route path="financeiro" element={<TabFinanceiro token={token || ''} />} />
          
          <Route path="auditoria" element={<TabAuditoria token={token || ''} />} />

          <Route path="/" element={<Navigate to="dashboard" replace />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </div>
    </div>
  )
}
