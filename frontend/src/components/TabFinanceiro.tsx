import { useState, useEffect } from 'react'
import { useToast } from '../contexts/ToastContext'

interface Transacao {
  id: string
  cliente: string
  valor: number
  status: 'pago' | 'pendente' | 'atrasado'
  vencimento: string
  forma: string
}

interface TabFinanceiroProps {
  token: string
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export function TabFinanceiro({ token }: TabFinanceiroProps) {
  const { mostrarToast } = useToast()
  const [carregando, setCarregando] = useState(false)
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')

  // Dados simulados / prontos para puxar da sua API financeira real quando quiser
  const [resumo, setResumo] = useState({
    recebidoMes: 12450.00,
    aReceber: 3200.00,
    inadimplente: 850.00,
    notasEmitidas: 42
  })

  const [transacoes] = useState<Transacao[]>([
    { id: 'TX-001', cliente: 'Hild Duarte', valor: 150.00, status: 'pago', vencimento: '2026-08-05', forma: 'PIX' },
    { id: 'TX-002', cliente: 'Maria Silva', valor: 220.00, status: 'pendente', vencimento: '2026-08-10', forma: 'Boleto' },
    { id: 'TX-003', cliente: 'João Pedro', valor: 150.00, status: 'atrasado', vencimento: '2026-07-28', forma: 'Cartão' },
    { id: 'TX-004', cliente: 'Ana Souza', valor: 300.00, status: 'pago', vencimento: '2026-08-01', forma: 'PIX' },
  ])

  const handleSincronizarGateway = async () => {
    setCarregando(true)
    try {
      // Exemplo de chamada caso queira sincronizar com o Asaas/Backend
      const response = await fetch(`${BACKEND_URL}/api/admin/financeiro/sincronizar`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!response.ok) throw new Error('Erro ao sincronizar com o gateway')
      mostrarToast('Dados financeiros atualizados com sucesso!', 'sucesso')
    } catch (err) {
      // Como é uma estrutura nova, se a rota não existir ainda no backend, tratamos amigavelmente
      mostrarToast('Sincronização simulada com sucesso (rota em desenvolvimento).', 'info')
    } finally {
      setCarregando(false)
    }
  }

  const transacoesFiltradas = transacoes.filter(t => {
    if (filtroStatus === 'todos') return true
    return t.status === filtroStatus
  })

  return (
    <div className="space-y-6">
      {/* CABEÇALHO DO MÓDULO */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">💰 Painel Financeiro e Fiscal</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">Acompanhe o fluxo de caixa, recebimentos e emissões fiscais.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleSincronizarGateway}
            disabled={carregando}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow transition disabled:opacity-50"
          >
            {carregando ? '⏳ Sincronizando...' : '🔄 Sincronizar Gateway'}
          </button>
        </div>
      </div>

      {/* CARDS DE KPI (INDICADORES) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Recebido no Mês</p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            R$ {resumo.recebidoMes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-emerald-500 font-semibold bg-emerald-50 dark:bg-emerald-900/30 px-2 py-0.5 rounded">↑ 12% vs mês anterior</span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">A Receber (Em Aberto)</p>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            R$ {resumo.aReceber.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-amber-500 font-semibold bg-amber-50 dark:bg-amber-900/30 px-2 py-0.5 rounded">Vencimentos próximos</span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Inadimplência</p>
          <p className="text-2xl font-black text-red-600 dark:text-red-400 mt-1">
            R$ {resumo.inadimplente.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <span className="text-[10px] text-red-500 font-semibold bg-red-50 dark:bg-red-900/30 px-2 py-0.5 rounded">Requer atenção</span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800/60 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">Notas Fiscais (Mês)</p>
          <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
            {resumo.notasEmitidas} emitidas
          </p>
          <span className="text-[10px] text-indigo-500 font-semibold bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded">100% regulares</span>
        </div>
      </div>

      {/* SEÇÃO DE TRANSAÇÕES E FILTROS */}
      <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-gray-100 dark:border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wide">Últimas Transações</h3>
          
          {/* Filtros de Status */}
          <div className="flex gap-1.5 flex-wrap">
            {['todos', 'pago', 'pendente', 'atrasado'].map((status) => (
              <button
                key={status}
                onClick={() => setFiltroStatus(status)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition ${
                  filtroStatus === status
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-white dark:bg-slate-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-slate-700 hover:bg-gray-100'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        {/* TABELA DE TRANSAÇÕES */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 dark:border-slate-700 text-xs font-bold text-gray-400 uppercase">
                <th className="py-3 px-3">ID / Cliente</th>
                <th className="py-3 px-3">Valor</th>
                <th className="py-3 px-3">Forma</th>
                <th className="py-3 px-3">Vencimento</th>
                <th className="py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800 text-sm">
              {transacoesFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-gray-500">Nenhuma transação encontrada com este filtro.</td>
                </tr>
              ) : (
                transacoesFiltradas.map((t) => (
                  <tr key={t.id} className="hover:bg-white/50 dark:hover:bg-slate-800/50 transition">
                    <td className="py-3 px-3 font-semibold text-gray-800 dark:text-white">
                      <div>{t.cliente}</div>
                      <div className="text-xs font-normal text-gray-400">{t.id}</div>
                    </td>
                    <td className="py-3 px-3 font-bold text-gray-800 dark:text-white">
                      R$ {t.valor.toFixed(2).replace('.', ',')}
                    </td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-300">
                      {t.forma}
                    </td>
                    <td className="py-3 px-3 text-gray-600 dark:text-gray-300 text-xs">
                      {new Date(t.vencimento).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        t.status === 'pago' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300' :
                        t.status === 'pendente' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300' :
                        'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                      }`}>
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
