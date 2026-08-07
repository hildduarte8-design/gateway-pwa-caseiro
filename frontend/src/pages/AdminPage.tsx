import { Link } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Header from '../components/Header'
import ClientesPage from './ClientesPage'
import TabAuditoria from '../components/TabAuditoria'
import { TabServicos } from '../components/TabServicos'
import { TabFinanceiro } from '../components/TabFinanceiro'
import { TabAnalytics } from '../components/TabAnalytics' // ✅ Importação do Analytics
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

  // ============================================================
  // ⚡ CACHE DE ANALYTICS (Evita fetch repetido na Visão Geral)
  // ============================================================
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
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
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

                  <Link
                    to="/admin/usuarios"
                    className="flex items-center gap-3 p-4 bg-white dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 rounded-xl hover:border-indigo-500/30 hover:bg-indigo-50/30 dark:hover:bg-slate-800 transition-all group shadow-xs"
                  >
                    <div className="w-10 h-10 rounded-lg bg-purple-50 dark:bg-purple-950/50 flex items-center justify-center text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform">
                      🛡️
                    </div>
                    <div>
                      <p className="text-sm font-bold text-gray-800 dark:text-white">Equipe & Permissões</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Cargos e acessos do sistema</p>
                    </div>
                  </Link>
                </div>
              </div>
            </div>
          } />

          {/* ROTAS DO ADMIN */}
          <Route path="clientes" element={<ClientesPage token={token || ''} />} />
          <Route path="servicos" element={<TabServicos token={token || ''} onMensagem={(msg: any) => mostrarToast(msg.texto || msg, msg.tipo || 'info')} BACKEND_URL={BACKEND_URL} />} />
          <Route path="financeiro" element={<TabFinanceiro token={token || ''} />} />
          
          {/* 📈 ROTA DE ANALYTICS ADICIONADA AQUI COM SEGURANÇA */}
          <Route path="analytics" element={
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
          } />

          <Route path="usuarios" element={<TabUsuarios token={token || ''} BACKEND_URL={BACKEND_URL} />} />
          
          <Route path="auditoria" element={
            <div>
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

          {/* Redirecionamento Padrão */}
          <Route path="/" element={<Navigate to="dashboard" replace />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
      </div>
    </div>
  )
}
