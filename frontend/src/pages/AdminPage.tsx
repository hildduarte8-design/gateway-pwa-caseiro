import { Link } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Header from '../components/Header'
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
    ltvMedio: 1850
  })
  const [carregandoAnalytics, setCarregandoAnalytics] = useState(false)
  const [expurgoCarregando, setExpurgoCarregando] = useState(false)
  const [ultimoExpurgo, setUltimoExpurgo] = useState<string | null>(null)

  const token = localStorage.getItem('token')

  const analyticsCache = useRef<{ data: AnalyticsStats; timestamp: number } | null>(null)

  const buscarAnalytics = async () => {
    if (analyticsCache.current && Date.now() - analyticsCache.current.timestamp < 5 * 60 * 1000) {
      setStats(analyticsCache.current.data)
      return
    }

    if (carregandoAnalytics) return
    setCarregandoAnalytics(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/analytics`, {
        headers: { Authorization: `Bearer ${token || ''}` },
      })
      if (response.ok) {
        const data = await response.json()
        const resolvedStats = data.data || {
          totalEmitido: 0, totalRecebido: 0, percentualRecebido: 0, taxaInadimplencia: 0, churnRate: 1.8, ltvMedio: 1850
        }
        
        analyticsCache.current = { data: resolvedStats, timestamp: Date.now() }
        setStats(resolvedStats)
      }
    } catch (err) {
      console.error('Erro ao buscar analytics:', err)
    } finally {
      setCarregandoAnalytics(false)
    }
  }

  const handleExpurgarLogsAgora = async () => {
    if (!window.confirm('Tem certeza? Isso vai deletar TODOS os logs com mais de 60 dias (irreversível).')) return
    setExpurgoCarregando(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/logs/expurgar-agora`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token || ''}` },
      })
      if (!response.ok) {
        const erro = await response.json()
        mostrarToast(erro.message || 'Erro ao expurgar logs', 'erro')
        return
      }
      const resultado = await response.json()
      mostrarToast(resultado.message || `✅ Logs expurgados com sucesso!`, 'sucesso')
      setUltimoExpurgo(new Date().toISOString())
    } catch (erro: any) {
      mostrarToast(erro.message || 'Erro ao expurgar logs', 'erro')
    } finally {
      setExpurgoCarregando(false)
    }
  }

  useEffect(() => {
    buscarAnalytics()
  }, [])

  return (
    <div>
      <Header />
      {/* Container principal limpo. Removi margins extras e bordas que criavam o efeito "caixa na caixa" no mobile */}
      <div className="bg-gray-50 dark:bg-slate-900 rounded-lg p-4 md:p-8 m-0 md:m-6 min-h-screen transition-colors">
        
        <Routes>
          {/* ========================================== */}
          {/* 🔥 VISÃO GERAL (DASHBOARD PREMIUM FINTECH) 🔥 */}
          {/* ========================================== */}
          <Route path="dashboard" element={
            <div className="space-y-8 max-w-7xl mx-auto">
              
              {/* Cabeçalho Otimizado (Linha única para título e badge no mobile) */}
              <div className="flex flex-col gap-1 border-b border-gray-200 dark:border-slate-800 pb-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
                    <span>📊</span> Visão Geral
                  </h2>
                  <span className="text-xs font-bold px-3 py-1 bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-400 rounded-full">
                    Mês Atual
                  </span>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  Acompanhe o desempenho financeiro e acesse as ferramentas do sistema.
                </p>
              </div>

              {/* Indicadores Premium (Fundo limpo, sem "card pai", grid responsivo) */}
              <div>
                <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-4 px-1">
                  Indicadores de Arrecadação
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  
                  {/* Card: Emitido */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700/50 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Faturamento Emitido</p>
                    </div>
                    <p className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">
                      R$ {(stats.totalEmitido || 0).toFixed(2).replace('.', ',')}
                    </p>
                  </div>

                  {/* Card: Recebido */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700/50 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Total Recebido</p>
                    </div>
                    <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                      R$ {(stats.totalRecebido || 0).toFixed(2).replace('.', ',')}
                    </p>
                  </div>

                  {/* Card: Inadimplência */}
                  <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700/50 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-2 h-2 rounded-full bg-red-500"></div>
                      <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">Taxa de Inadimplência</p>
                    </div>
                    <p className="text-3xl font-black text-red-600 dark:text-red-400 tracking-tight">
                      {Number(stats.taxaInadimplencia || 0).toFixed(1)}%
                    </p>
                  </div>

                </div>

                {/* Barra de Progresso Isolada */}
                <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-700/50">
                  <div className="flex justify-between items-end mb-3">
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">Progresso Geral</span>
                    <span className="text-lg text-indigo-600 dark:text-indigo-400 font-black">
                      {(stats.percentualRecebido || 0).toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full h-3 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-1000 ease-out" 
                      style={{ width: `${stats.percentualRecebido || 0}%` }} 
                    />
                  </div>
                </div>
              </div>

              {/* Ações Rápidas Premium (Grid 2x2 no mobile, 4 colunas no Desktop) */}
              <div>
                <h3 className="text-xs font-bold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-4 px-1">
                  Ações Rápidas
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                  
                  <Link
                    to="/admin/clientes"
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl hover:border-indigo-300 hover:shadow-md transition-all group cursor-pointer text-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-indigo-50 dark:bg-indigo-900/40 flex items-center justify-center text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform text-2xl">
                      👥
                    </div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white mt-1">Clientes</p>
                  </Link>

                  <Link
                    to="/admin/servicos"
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl hover:border-emerald-300 hover:shadow-md transition-all group cursor-pointer text-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-900/40 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform text-2xl">
                      ⚙️
                    </div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white mt-1">Serviços</p>
                  </Link>

                  <Link
                    to="/admin/financeiro"
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl hover:border-amber-300 hover:shadow-md transition-all group cursor-pointer text-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-amber-50 dark:bg-amber-900/40 flex items-center justify-center text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform text-2xl">
                      💰
                    </div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white mt-1">Financeiro</p>
                  </Link>

                  <Link
                    to="/admin/usuarios"
                    className="flex flex-col items-center justify-center gap-2 p-5 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl hover:border-purple-300 hover:shadow-md transition-all group cursor-pointer text-center"
                  >
                    <div className="w-12 h-12 rounded-full bg-purple-50 dark:bg-purple-900/40 flex items-center justify-center text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform text-2xl">
                      🛡️
                    </div>
                    <p className="text-sm font-bold text-gray-800 dark:text-white mt-1">Equipe</p>
                  </Link>

                </div>
              </div>

            </div>
          } />

          {/* ========================================== */}
          {/* DEMAIS ROTAS INTACTAS */}
          {/* ========================================== */}
          <Route path="clientes" element={
            <div className="bg-white dark:bg-slate-900 rounded-lg p-4 md:p-8 shadow-sm border border-gray-100 dark:border-slate-800">
              <ClientesPage token={token || ''} />
            </div>
          } />
          <Route path="servicos" element={
            <div className="bg-white dark:bg-slate-900 rounded-lg p-4 md:p-8 shadow-sm border border-gray-100 dark:border-slate-800">
              <TabServicos token={token || ''} onMensagem={(msg: any) => mostrarToast(msg.texto || msg, msg.tipo || 'info')} BACKEND_URL={BACKEND_URL} />
            </div>
          } />
          <Route path="financeiro" element={
            <div className="bg-white dark:bg-slate-900 rounded-lg p-4 md:p-8 shadow-sm border border-gray-100 dark:border-slate-800">
              <TabFinanceiro token={token || ''} />
            </div>
          } />
          
          <Route path="analytics" element={
            <div className="bg-white dark:bg-slate-900 rounded-lg p-4 md:p-8 shadow-sm border border-gray-100 dark:border-slate-800">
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
                  { id: 'TX-001', cliente: 'Hild Duarte', valor: 150.00, status: 'pago', vencimento: '2026-08-05', forma: 'PIX' },
                  { id: 'TX-002', cliente: 'Maria Silva', valor: 220.00, status: 'pendente', vencimento: '2026-08-10', forma: 'Boleto' },
                  { id: 'TX-003', cliente: 'João Pedro', valor: 150.00, status: 'atrasado', vencimento: '2026-07-28', forma: 'Cartão' },
                  { id: 'TX-004', cliente: 'Ana Souza', valor: 300.00, status: 'pago', vencimento: '2026-08-01', forma: 'PIX' },
                ]} 
              />
            </div>
          } />

          <Route path="usuarios" element={
            <div className="bg-white dark:bg-slate-900 rounded-lg p-4 md:p-8 shadow-sm border border-gray-100 dark:border-slate-800">
              <TabUsuarios token={token || ''} BACKEND_URL={BACKEND_URL} />
            </div>
          } />
          
          <Route path="auditoria" element={
            <div className="bg-white dark:bg-slate-900 rounded-lg p-4 md:p-8 shadow-sm border border-gray-100 dark:border-slate-800">
              <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300">🧹 Expurgo de Logs (LGPD C-03)</h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Logs antigos são limpos automaticamente às 02:00.</p>
                  {ultimoExpurgo && <p className="text-xs text-green-600 mt-1">✅ Último expurgo manual: {new Date(ultimoExpurgo).toLocaleString('pt-BR')}</p>}
                </div>
                <button onClick={handleExpurgarLogsAgora} disabled={expurgoCarregando} className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-medium text-sm disabled:opacity-50 cursor-pointer">
                  {expurgoCarregando ? '⏳ Expurgando...' : '🧹 Limpar Logs Agora'}
                </button>
              </div>
              <TabAuditoria token={token || ''} />
            </div>
          } />

          <Route path="/" element={<Navigate to="dashboard" replace />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </div>
    </div>
  )
}
