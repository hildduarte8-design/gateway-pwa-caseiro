import { useState, useEffect } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Header from '../components/Header'
import TabClientes from '../components/TabClientes'
import TabAuditoria from '../components/TabAuditoria'
import TabDesativados from '../components/TabDesativados'
import { TabServicos } from '../components/TabServicos'

interface AnalyticsStats {
  totalEmitido?: number
  totalRecebido?: number
  percentualRecebido?: number
  taxaInadimplencia?: number
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function AdminPage() {
  const [stats, setStats] = useState<AnalyticsStats>({
    totalEmitido: 0,
    totalRecebido: 0,
    percentualRecebido: 0,
    taxaInadimplencia: 0
  })
  const [mensagem, setMensagem] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)
  const [carregandoAnalytics, setCarregandoAnalytics] = useState(false)
  const [expurgoCarregando, setExpurgoCarregando] = useState(false)
  const [ultimoExpurgo, setUltimoExpurgo] = useState<string | null>(null)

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

  const handleExpurgarLogsAgora = async () => {
    if (!window.confirm('Tem certeza? Isso vai deletar TODOS os logs com mais de 60 dias (irreversível).')) return
    setExpurgoCarregando(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/logs/expurgar-agora`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        const erro = await response.json()
        setMensagem({ tipo: 'erro', texto: erro.message || 'Erro ao expurgar logs' })
        return
      }
      const resultado = await response.json()
      setMensagem({ tipo: 'sucesso', texto: resultado.message || `✅ Logs expurgados com sucesso!` })
      setUltimoExpurgo(new Date().toISOString())
    } catch (erro: any) {
      setMensagem({ tipo: 'erro', texto: erro.message || 'Erro ao expurgar logs' })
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
        
        {/* ============ MENSAGENS GLOBAIS ============ */}
        {mensagem && (
          <div className={`mb-6 px-4 py-3 rounded-lg text-sm border-2 transition-colors ${
            mensagem.tipo === 'erro'
              ? 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
              : 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-800 text-green-800 dark:text-green-300'
          }`}>
            {mensagem.texto}
          </div>
        )}

        {/* ============ ROTEADOR INTERNO DO ADMIN ============ */}
        <Routes>
          {/* VISÃO GERAL (DASHBOARD) */}
          <Route path="dashboard" element={
            <div>
              <h2 className="text-xl font-bold mb-6 text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-4">
                📊 Visão Geral
              </h2>
              <div className="mb-8 p-4 md:p-5 bg-slate-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800 rounded-2xl">
                <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-4">Desempenho Financeiro (Mês Atual)</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                  <div className="bg-white dark:bg-slate-800/60 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Faturamento Emitido</p>
                    <p className="text-xl font-black text-gray-800 dark:text-white">R$ {(stats.totalEmitido || 0).toFixed(2).replace('.', ',')}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800/60 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Total Recebido</p>
                    <p className="text-xl font-black text-green-600 dark:text-green-400">R$ {(stats.totalRecebido || 0).toFixed(2).replace('.', ',')}</p>
                  </div>
                  <div className="bg-white dark:bg-slate-800/60 p-4 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800">
                    <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Taxa de Inadimplência</p>
                    <p className="text-xl font-black text-red-600 dark:text-red-400">{Number(stats.taxaInadimplencia || 0).toFixed(1)}%</p>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between items-center text-xs font-bold text-gray-500 mb-1.5">
                    <span>Progresso de Arrecadação</span>
                    <span className="text-indigo-600 dark:text-indigo-400">{(stats.percentualRecebido || 0).toFixed(0)}% recebido</span>
                  </div>
                  <div className="w-full h-3 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500" style={{ width: `${stats.percentualRecebido || 0}%` }} />
                  </div>
                </div>
              </div>
            </div>
          } />

          {/* DEMAIS ABAS */}
          <Route path="clientes" element={<TabClientes token={token || ''} onMensagem={setMensagem} onUpdateAnalytics={buscarAnalytics} />} />
          <Route path="desativados" element={<TabDesativados token={token || ''} onMensagem={setMensagem} onUpdateAnalytics={buscarAnalytics} />} />
          <Route path="servicos" element={<TabServicos token={token || ''} onMensagem={setMensagem} BACKEND_URL={BACKEND_URL} />} />
          <Route path="financeiro" element={<div className="p-8 text-center text-gray-500 font-medium">💰 Em breve: Módulo Financeiro e Fiscal</div>} />
          
          <Route path="auditoria" element={
            <div>
              <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300">🧹 Expurgo de Logs (LGPD C-03)</h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Logs antigos são limpos automaticamente às 02:00.</p>
                  {ultimoExpurgo && <p className="text-xs text-green-600 mt-1">✅ Último expurgo manual: {new Date(ultimoExpurgo).toLocaleString('pt-BR')}</p>}
                </div>
                <button onClick={handleExpurgarLogsAgora} disabled={expurgoCarregando} className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 font-medium text-sm disabled:opacity-50">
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
