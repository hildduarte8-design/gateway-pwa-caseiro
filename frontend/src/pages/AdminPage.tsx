import { Link, Routes, Route, Navigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import {
  BarChart3,
  Users,
  Package,
  CircleDollarSign,
  ShieldCheck,
} from 'lucide-react'
import ClientesPage from './ClientesPage'
import TabAuditoria from '../components/TabAuditoria'
import { TabServicos } from '../components/TabServicos'
import { TabFinanceiro } from '../components/TabFinanceiro'
import { TabAnalytics } from '../components/TabAnalytics'
import TabUsuarios from '../components/TabUsuarios' 
import { useToast } from '../contexts/ToastContext'

interface AnalyticsStats {
  totalEmitido?: number
  totalRecebido?: number
  percentualRecebido?: number
  taxaInadimplencia?: number
  churnRate?: number
  ltvMedio?: number
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function AdminPage() {
  const { mostrarToast } = useToast()

  const [stats, setStats] = useState<AnalyticsStats>({
    totalEmitido: 0,
    totalRecebido: 0,
    percentualRecebido: 0,
    taxaInadimplencia: 0,
    churnRate: 1.8,
    ltvMedio: 1850,
  })
  const [carregandoAnalytics, setCarregandoAnalytics] = useState(false)

  const token = localStorage.getItem('token')

  const buscarAnalytics = async () => {
    if (carregandoAnalytics) return
    setCarregandoAnalytics(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/analytics`, {
        headers: { Authorization: `Bearer ${token || ''}` },
      })
      if (response.ok) {
        const data = await response.json()
        setStats(
          data.data || {
            totalEmitido: 0,
            totalRecebido: 0,
            percentualRecebido: 0,
            taxaInadimplencia: 0,
            churnRate: 1.8,
            ltvMedio: 1850,
          }
        )
      } else {
        console.warn(`Analytics indisponível (Status: ${response.status})`)
      }
    } catch (err) {
      console.error('Erro ao buscar analytics:', err)
    } fontally {
      setCarregandoAnalytics(false)
    }
  }

  useEffect(() => {
    buscarAnalytics()
  }, [])

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full space-y-6">
      <Routes>
        {/* ========================================== */}
        {/* VISÃO GERAL (DASHBOARD) */}
        {/* ========================================== */}
        <Route
          path="dashboard"
          element={
            <div className="space-y-8">
              {/* Header da Seção */}
              <div className="flex flex-col gap-1 border-b border-gray-200/80 dark:border-slate-800/80 pb-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
                    <BarChart3 className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span>Visão Geral</span>
                  </h2>
                  <span className="text-xs font-extrabold px-3 py-1 bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-full shadow-2xs">
                    Mês Atual
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">
                  Acompanhe o desempenho financeiro e acesse as ferramentas do sistema.
                </p>
              </div>

              {/* Indicadores */}
              <div>
                <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-4 px-1">
                  Indicadores de Arrecadação
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  {/* Faturamento */}
                  <div className="bg-white/90 dark:bg-[#0b0f19]/90 p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 flex flex-col justify-between hover:border-indigo-500/30 transition-all">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-semibold">
                        Faturamento Emitido
                      </p>
                    </div>
                    <p className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                      R$ {(stats.totalEmitido || 0).toFixed(2).replace('.', ',')}
                    </p>
                  </div>

                  {/* Recebido */}
                  <div className="bg-white/90 dark:bg-[#0b0f19]/90 p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 flex flex-col justify-between hover:border-emerald-500/30 transition-all">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                      <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-semibold">
                        Total Recebido
                      </p>
                    </div>
                    <p className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                      R$ {(stats.totalRecebido || 0).toFixed(2).replace('.', ',')}
                    </p>
                  </div>

                  {/* Inadimplência */}
                  <div className="bg-white/90 dark:bg-[#0b0f19]/90 p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80 flex flex-col justify-between hover:border-rose-500/30 transition-all">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                      <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-semibold">
                        Taxa de Inadimplência
                      </p>
                    </div>
                    <p className="text-2xl sm:text-3xl font-black text-rose-600 dark:text-rose-400 tracking-tight">
                      {Number(stats.taxaInadimplencia || 0).toFixed(1)}%
                    </p>
                  </div>
                </div>

                {/* Barra de Progresso */}
                <div className="bg-white/90 dark:bg-[#0b0f19]/90 p-5 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80">
                  <div className="flex justify-between items-end mb-3">
                    <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                      Progresso Geral
                    </span>
                    <span className="text-base sm:text-lg text-indigo-600 dark:text-indigo-400 font-black">
                      {(stats.percentualRecebido || 0).toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${stats.percentualRecebido || 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Ações Rápidas */}
              <div>
                <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-4 px-1">
                  Ações Rápidas
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                  <Link
                    to="/admin/clientes"
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl hover:border-indigo-500/40 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs transition-all group cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                      <Users className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-extrabold text-gray-800 dark:text-gray-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                      Clientes
                    </p>
                  </Link>

                  <Link
                    to="/admin/servicos"
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl hover:border-emerald-500/40 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs transition-all group cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                      <Package className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-extrabold text-gray-800 dark:text-gray-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                      Serviços
                    </p>
                  </Link>

                  <Link
                    to="/admin/financeiro"
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl hover:border-amber-500/40 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs transition-all group cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
                      <CircleDollarSign className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-extrabold text-gray-800 dark:text-gray-200 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                      Financeiro
                    </p>
                  </Link>

                  <Link
                    to="/admin/usuarios"
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white/90 dark:bg-[#0b0f19]/90 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl hover:border-purple-500/40 hover:-translate-y-0.5 active:scale-[0.98] shadow-xs transition-all group cursor-pointer text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
                  >
                    <div className="w-12 h-12 rounded-2xl bg-purple-50 dark:bg-purple-950/60 flex items-center justify-center text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform">
                      <ShieldCheck className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-extrabold text-gray-800 dark:text-gray-200 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                      Equipe
                    </p>
                  </Link>
                </div>
              </div>
            </div>
          }
        />

        {/* ========================================== */}
        {/* ROTAS ADICIONAIS */}
        {/* ========================================== */}
        <Route path="clientes" element={<ClientesPage token={token || ''} />} />

        <Route
          path="servicos"
          element={
            <TabServicos
              token={token || ''}
              onMensagem={(msg: any) => mostrarToast(msg.texto || msg, msg.tipo || 'info')}
              BACKEND_URL={BACKEND_URL}
            />
          }
        />

        <Route path="financeiro" element={<TabFinanceiro token={token || ''} />} />

        <Route
          path="analytics"
          element={
            <TabAnalytics
              dadosGrafico={[
                { mes: 'Mar', real: 9800, projecao: 9800 },
                { mes: 'Abr', real: 10500, projecao: 10500 },
                { mes: 'Mai', real: 11200, projecao: 11200 },
                { mes: 'Jun', real: 11900, projecao: 11900 },
                { mes: 'Jul', real: 12450, projecao: 12450 },
                { mes: 'Ago (Atual)', real: 12450, projecao: 14200 },
                { mes: 'Set (Proj.)', real: 0, projecao: 15600 },
              ]}
              resumo={stats}
              transacoes={[
                { id: 'TX-001', cliente: 'Hild Duarte', valor: 150.0, status: 'pago', vencimento: '2026-08-05', forma: 'PIX' },
                { id: 'TX-002', cliente: 'Maria Silva', valor: 220.0, status: 'pendente', vencimento: '2026-08-10', forma: 'Boleto' },
                { id: 'TX-003', cliente: 'João Pedro', valor: 150.0, status: 'atrasado', vencimento: '2026-07-28', forma: 'Cartão' },
                { id: 'TX-004', cliente: 'Ana Souza', valor: 300.0, status: 'pago', vencimento: '2026-08-01', forma: 'PIX' },
              ]}
            />
          }
        />

        <Route
          path="usuarios"
          element={<TabUsuarios token={token || ''} BACKEND_URL={BACKEND_URL} />}
        />

        <Route path="auditoria" element={<TabAuditoria token={token || ''} />} />

        <Route path="/" element={<Navigate to="dashboard" replace />} />
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Routes>
    </div>
  )
}
