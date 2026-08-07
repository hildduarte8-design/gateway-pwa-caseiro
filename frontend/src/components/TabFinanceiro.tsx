import { useState, useMemo } from 'react'
import { useToast } from '../contexts/ToastContext'
import EmptyState from './EmptyState'
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip as RechartsTooltip, 
  CartesianGrid 
} from 'recharts'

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

// 📊 Dados simulados para o Gráfico de MRR e Projeção de Caixa
const dadosGraficoFluxo = [
  { mes: 'Mar', real: 9800, projecao: 9800 },
  { mes: 'Abr', real: 10500, projecao: 10500 },
  { mes: 'Mai', real: 11200, projecao: 11200 },
  { mes: 'Jun', real: 11900, projecao: 11900 },
  { mes: 'Jul', real: 12450, projecao: 12450 },
  { mes: 'Ago (Atual)', real: 12450, projecao: 14200 }, // Projeção para o fim do mês
  { mes: 'Set (Proj.)', real: 0, projecao: 15600 },
]

export function TabFinanceiro({ token }: TabFinanceiroProps) {
  const { mostrarToast } = useToast()
  const [carregando, setCarregando] = useState(false)
  
  // UX Inteligente: Filtros e Paginação
  const [filtroBusca, setFiltroBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  const [resumo] = useState({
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
      const response = await fetch(`${BACKEND_URL}/api/admin/financeiro/sincronizar`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!response.ok) throw new Error('Erro ao sincronizar com o gateway')
      mostrarToast('Dados financeiros atualizados com sucesso!', 'sucesso')
    } catch (err) {
      mostrarToast('Sincronização simulada com sucesso (rota em desenvolvimento).', 'info')
    } finally {
      setCarregando(false)
    }
  }

  const transacoesFiltradas = useMemo(() => {
    return transacoes.filter((t) => {
      if (filtroStatus !== 'todos' && t.status !== filtroStatus) return false;
      const termo = filtroBusca.toLowerCase();
      return (
        t.cliente.toLowerCase().includes(termo) ||
        t.id.toLowerCase().includes(termo) ||
        t.forma.toLowerCase().includes(termo)
      );
    });
  }, [transacoes, filtroStatus, filtroBusca]);

  const totalPaginas = Math.ceil(transacoesFiltradas.length / itensPorPagina) || 1;
  const indexInicio = (paginaAtual - 1) * itensPorPagina;
  const transacoesPaginadas = transacoesFiltradas.slice(indexInicio, indexInicio + itensPorPagina);

  useMemo(() => { setPaginaAtual(1) }, [filtroBusca, filtroStatus, itensPorPagina]);

  const precisaPaginacao = transacoes.length > 10;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            💰 Painel Financeiro e Fiscal
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Acompanhe o fluxo de caixa, recebimentos e projeções de receita em tempo real.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleSincronizarGateway}
            disabled={carregando}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-lg shadow-sm shadow-indigo-600/20 transition-colors disabled:opacity-50"
          >
            {carregando ? '⏳ Sincronizando...' : '🔄 Sincronizar Gateway'}
          </button>
        </div>
      </div>

      {/* Cards de Resumo Premium */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm flex flex-col justify-between group hover:border-emerald-200 dark:hover:border-emerald-800/50 transition-colors">
          <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold mb-1">Recebido no Mês</p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            R$ {resumo.recebidoMes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <div className="mt-3">
            <span className="inline-flex items-center text-[11px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400 px-2 py-1 rounded-md">
              ↑ 12% vs mês anterior
            </span>
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm flex flex-col justify-between group hover:border-amber-200 dark:hover:border-amber-800/50 transition-colors">
          <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold mb-1">A Receber (Em Aberto)</p>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400">
            R$ {resumo.aReceber.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <div className="mt-3">
            <span className="inline-flex items-center text-[11px] font-bold text-amber-700 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-400 px-2 py-1 rounded-md">
              📅 Vencimentos próximos
            </span>
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm flex flex-col justify-between group hover:border-red-200 dark:hover:border-red-800/50 transition-colors">
          <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold mb-1">Inadimplência</p>
          <p className="text-2xl font-black text-red-600 dark:text-red-400">
            R$ {resumo.inadimplente.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <div className="mt-3">
            <span className="inline-flex items-center text-[11px] font-bold text-red-700 bg-red-50 dark:bg-red-900/30 dark:text-red-400 px-2 py-1 rounded-md">
              ⚠️ Requer atenção
            </span>
          </div>
        </div>

        <div className="p-5 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm flex flex-col justify-between group hover:border-indigo-200 dark:hover:border-indigo-800/50 transition-colors">
          <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold mb-1">Notas Fiscais (Mês)</p>
          <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {resumo.notasEmitidas} <span className="text-lg font-bold text-gray-400 dark:text-gray-500">emitidas</span>
          </p>
          <div className="mt-3">
            <span className="inline-flex items-center text-[11px] font-bold text-indigo-700 bg-indigo-50 dark:bg-indigo-900/30 dark:text-indigo-400 px-2 py-1 rounded-md">
              ✅ 100% regulares
            </span>
          </div>
        </div>
      </div>

      {/* 📈 GRÁFICO DE PROJEÇÃO DE CAIXA E MRR */}
      <div className="p-6 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              📊 Evolução de Receita & Projeção de Caixa
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Histórico de faturamento real comparado com a projeção dos próximos ciclos.
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold">
            <span className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
              <span className="w-3 h-3 rounded-full bg-indigo-500 inline-block"></span> Faturamento Real
            </span>
            <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block"></span> Projeção de Caixa
            </span>
          </div>
        </div>

        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dadosGraficoFluxo} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorReal" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorProjecao" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.15} />
              <XAxis dataKey="mes" stroke="#94a3b8" fontSize={12} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} tickFormatter={(val: number) => `R$ ${val}`} />
              <RechartsTooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                formatter={(value: any) => [`R$ ${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, '']}
              />
              <Area type="monotone" dataKey="real" name="Faturamento Real" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorReal)" />
              <Area type="monotone" dataKey="projecao" name="Projeção" stroke="#10b981" strokeWidth={2} strokeDasharray="4 4" fillOpacity={1} fill="url(#colorProjecao)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Barra de Ferramentas (Toolbar) */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white dark:bg-slate-800 p-4 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm">
        <div className="w-full xl:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-gray-400">🔍</span>
          </div>
          <input
            type="text"
            placeholder="Buscar por ID, cliente ou forma..."
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-gray-900 dark:text-white"
            value={filtroBusca}
            onChange={(e) => setFiltroBusca(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <div className="flex bg-gray-100 dark:bg-slate-900 p-1 rounded-lg border border-gray-200 dark:border-slate-700 w-full sm:w-auto overflow-x-auto">
            {['todos', 'pago', 'pendente', 'atrasado'].map((status) => (
              <button
                key={status}
                onClick={() => setFiltroStatus(status)}
                className={`flex-1 sm:flex-none px-4 py-1.5 rounded-md text-xs font-bold capitalize transition-all whitespace-nowrap ${
                  filtroStatus === status
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm border border-gray-200 dark:border-slate-600'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 border border-transparent'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {precisaPaginacao && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 border-l border-gray-200 dark:border-slate-700 pl-3">
              <span>Mostrar:</span>
              <select 
                value={itensPorPagina} 
                onChange={(e) => setItensPorPagina(Number(e.target.value))} 
                className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg p-1.5 focus:ring-indigo-500 outline-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={30}>30</option>
                <option value={50}>50</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Tabela Padrão Ouro */}
      <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto min-h-[200px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-700">
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">ID / Cliente</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Valor / Forma</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Vencimento</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">Status</th>
              </tr>
            </thead>
            <tbody>
              {transacoesPaginadas.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8">
                    <EmptyState 
                      icone={filtroBusca || filtroStatus !== 'todos' ? "🔍" : "🧾"} 
                      titulo={filtroBusca || filtroStatus !== 'todos' ? "Nenhuma transação encontrada" : "Nenhuma movimentação"} 
                      subtitulo={filtroBusca || filtroStatus !== 'todos' ? "Tente ajustar seus filtros." : "As faturas emitidas aparecerão aqui."} 
                    />
                  </td>
                </tr>
              ) : (
                transacoesPaginadas.map((t) => (
                  <tr key={t.id} className="border-b border-gray-200 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors group">
                    <td className="p-4">
                      <p className="font-bold text-gray-900 dark:text-white text-sm">{t.cliente}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{t.id}</p>
                    </td>
                    <td className="p-4">
                      <p className="font-bold text-gray-900 dark:text-white text-sm">
                        R$ {t.valor.toFixed(2).replace('.', ',')}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-medium">{t.forma}</p>
                    </td>
                    <td className="p-4">
                      <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {new Date(t.vencimento).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                      </p>
                    </td>
                    <td className="p-4 text-right">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide border ${
                        t.status === 'pago' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50' :
                        t.status === 'pendente' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50' :
                        'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800/50'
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

        {precisaPaginacao && totalPaginas > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 gap-4">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Mostrando <span className="font-bold text-gray-900 dark:text-white">{transacoesFiltradas.length === 0 ? 0 : indexInicio + 1}</span> até <span className="font-bold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, transacoesFiltradas.length)}</span> de <span className="font-bold text-gray-900 dark:text-white">{transacoesFiltradas.length}</span> transações
            </span>
            
            <div className="flex items-center gap-2">
              <button onClick={() => setPaginaAtual(prev => Math.max(prev - 1, 1))} disabled={paginaAtual === 1} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm">
                Anterior
              </button>
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400 px-2">
                Página {paginaAtual} de {totalPaginas}
              </span>
              <button onClick={() => setPaginaAtual(prev => Math.min(prev + 1, totalPaginas))} disabled={paginaAtual === totalPaginas} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm">
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
