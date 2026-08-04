import { useState, useEffect } from 'react'
import Header from '../components/Header'
import TabClientes from '../components/TabClientes'
import TabAuditoria from '../components/TabAuditoria'
import TabDesativados from '../components/TabDesativados'
import { TabServicos } from '../components/TabServicos';

interface AnalyticsStats {
  totalEmitido?: number
  totalRecebido?: number
  percentualRecebido?: number
  taxaInadimplencia?: number
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function AdminPage() {
  const [abaAtiva, setAbaAtiva] = useState<'clientes' | 'auditoria' | 'desativados' | 'servicos'>('clientes')
  const [stats, setStats] = useState<AnalyticsStats>({
    totalEmitido: 0,
    totalRecebido: 0,
    percentualRecebido: 0,
    taxaInadimplencia: 0
  })
  const [mensagem, setMensagem] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)
  const [carregandoAnalytics, setCarregandoAnalytics] = useState(false)

  // ✅ Estados do C-03 (Expurgo de Logs)
  const [expurgoCarregando, setExpurgoCarregando] = useState(false)
  const [ultimoExpurgo, setUltimoExpurgo] = useState<string | null>(null)

  const token = localStorage.getItem('token')

  console.log('AdminPage renderizou às', new Date().toLocaleTimeString())

  const buscarAnalytics = async () => {
    // Evita chamadas paralelas
    if (carregandoAnalytics) return

    setCarregandoAnalytics(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        setStats(data.data || {
          totalEmitido: 0,
          totalRecebido: 0,
          percentualRecebido: 0,
          taxaInadimplencia: 0
        })
      }
    } catch (err) {
      console.error('Erro ao buscar analytics:', err)
    } finally {
      setCarregandoAnalytics(false)
    }
  }

  // ✅ Função de Expurgo Manual de Logs (C-03)
  const handleExpurgarLogsAgora = async () => {
    if (!window.confirm('Tem certeza? Isso vai deletar TODOS os logs com mais de 60 dias (irreversível).')) {
      return
    }

    setExpurgoCarregando(true)

    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/logs/expurgar-agora`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })

      if (!response.ok) {
        const erro = await response.json()
        setMensagem({ tipo: 'erro', texto: erro.message || 'Erro ao expurgar logs' })
        return
      }

      const resultado = await response.json()

      // Mostrar resultado usando o sistema de mensagens existente
      setMensagem({
        tipo: 'sucesso',
        texto: resultado.message || `✅ Logs expurgados com sucesso!`
      })

      // Armazenar timestamp do último expurgo
      setUltimoExpurgo(new Date().toISOString())

    } catch (erro: any) {
      console.error('Erro ao expurgar logs:', erro)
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
      <div className="bg-white dark:bg-slate-900 rounded-lg p-6 md:p-8 m-4 md:m-6 shadow-sm border border-gray-100 dark:border-slate-800 transition-colors">
      {/* ============ CABEÇALHO COM ABAS ============ */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
        <div className="flex gap-4 flex-wrap">
          <button
            onClick={() => setAbaAtiva('clientes')}
            className={`text-xl font-bold pb-2 transition-all ${
              abaAtiva === 'clientes'
                ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
                : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
            }`}
          >
            Clientes
          </button>
          <button
            onClick={() => setAbaAtiva('auditoria')}
            className={`text-xl font-bold pb-2 transition-all ${
              abaAtiva === 'auditoria'
                ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
                : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
            }`}
          >
            Auditoria
          </button>
          <button
            onClick={() => setAbaAtiva('desativados')}
            className={`text-xl font-bold pb-2 transition-all ${
              abaAtiva === 'desativados'
                ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
                : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
            }`}
          >
            Desativados
          </button>
          <button
            onClick={() => setAbaAtiva('servicos')}
            className={`px-4 py-2 font-semibold rounded-t-lg transition ${
              abaAtiva === 'servicos'
                ? 'bg-indigo-600 text-white'
                : 'bg-gray-200 dark:bg-slate-700 text-gray-900 dark:text-gray-300'
            }`}
          >
            ⚙️ Serviços
          </button>
        </div>
      </div>

      {/* ============ MINI-ANALYTICS ============ */}
      <div className="mb-8 p-5 bg-slate-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800 rounded-2xl transition-colors">
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-4">Desempenho Financeiro (Mês Atual)</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div className="bg-white dark:bg-slate-800/60 p-4 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Faturamento Emitido</p>
            <p className="text-xl font-black text-gray-800 dark:text-white">
              R$ {(stats.totalEmitido || 0).toFixed(2).replace('.', ',')}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800/60 p-4 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Total Recebido</p>
            <p className="text-xl font-black text-green-600 dark:text-green-400">
              R$ {(stats.totalRecebido || 0).toFixed(2).replace('.', ',')}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800/60 p-4 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Taxa de Inadimplência</p>
            <p className="text-xl font-black text-red-600 dark:text-red-400">
              {Number(stats.taxaInadimplencia || 0).toFixed(1)}%
            </p>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5">
            <span>Progresso de Arrecadação</span>
            <span className="text-indigo-600 dark:text-indigo-400">{(stats.percentualRecebido || 0).toFixed(0)}% recebido</span>
          </div>
          <div className="w-full h-3 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden transition-colors">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${stats.percentualRecebido || 0}%` }}
            />
          </div>
        </div>
      </div>

      {/* ============ MENSAGENS ============ */}
      {mensagem && (
        <div
          className={`mb-4 px-4 py-2 rounded-lg text-sm border-2 transition-colors ${
            mensagem.tipo === 'erro'
              ? 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
              : 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-800 text-green-800 dark:text-green-300'
          }`}
        >
          {mensagem.texto}
        </div>
      )}

      {/* ============ ABAS DINÂMICAS ============ */}
      {abaAtiva === 'clientes' && (
        <TabClientes
          token={token || ''}
          onMensagem={setMensagem}
          onUpdateAnalytics={buscarAnalytics}
        />
      )}

      {abaAtiva === 'auditoria' && (
        <div>
          {/* ✅ BOTÃO E INFO DE EXPURGO MANUAL (C-03) */}
          <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800 rounded-xl flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300">🧹 Expurgo de Logs (LGPD C-03)</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Logs com mais de 60 dias são limpos automaticamente todo dia às 02:00 UTC.
              </p>
              {ultimoExpurgo && (
                <p className="text-xs text-green-600 dark:text-green-400 mt-1 font-medium">
                  ✅ Último expurgo manual: {new Date(ultimoExpurgo).toLocaleString('pt-BR')}
                </p>
              )}
            </div>

            <button
              onClick={handleExpurgarLogsAgora}
              disabled={expurgoCarregando}
              className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition font-medium text-sm flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              title="Deletar logs com 60+ dias imediatamente"
            >
              {expurgoCarregando ? (
                <>
                  <span className="animate-spin">⏳</span>
                  Expurgando...
                </>
              ) : (
                <>
                  🧹 Limpar Logs Agora
                </>
              )}
            </button>
          </div>

          <TabAuditoria token={token || ''} />
        </div>
      )}

      {abaAtiva === 'desativados' && (
        <TabDesativados
          token={token || ''}
          onMensagem={setMensagem}
          onUpdateAnalytics={buscarAnalytics}
        />
      )}

      {abaAtiva === 'servicos' && (
        <TabServicos
          token={token || ''}
          onMensagem={setMensagem}
          BACKEND_URL={BACKEND_URL}
        />
      )}
    </div>
  </div>
  )
}
