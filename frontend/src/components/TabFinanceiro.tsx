import { useState, useMemo } from 'react'
import { useToast } from '../contexts/ToastContext'
import EmptyState from './EmptyState'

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
  
  const [filtroBusca, setFiltroBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // Resumo estritamente operacional (focado no dia a dia)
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
            💰 Operacional Financeiro e Faturas
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Acompanhe status de pagamentos, faturas em aberto e sincronização com o gateway.
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <button
            onClick={handleSincronizarGateway}
            disabled={carregando}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm shadow-indigo-600/20 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {carregando ? '⏳ Sincronizando...' : '🔄 Sincronizar Gateway'}
          </button>
        </div>
      </div>

      {/* Grid de 4 Cards de Resumo Operacional */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm flex flex-col justify-between">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">Recebido no Mês</p>
          <p className="text-xl font-black text-emerald-600 dark:text-emerald-400">
            R$ {resumo.recebidoMes.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-2 inline-flex items-center text-[10px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-900/30 dark:text-emerald-400 px-1.5 py-0.5 rounded w-fit">
            ↑ 12% vs anterior
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm flex flex-col justify-between">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">A Receber</p>
          <p className="text-xl font-black text-amber-600 dark:text-amber-400">
            R$ {resumo.aReceber.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-2 inline-flex items-center text-[10px] font-bold text-amber-700 bg-amber-50 dark:bg-amber-900/30 dark:text-amber-400 px-1.5 py-0.5 rounded w-fit">
            📅 Próximos dias
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm flex flex-col justify-between">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">Inadimplência</p>
          <p className="text-xl font-black text-red-600 dark:text-red-400">
            R$ {resumo.inadimplente.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <span className="mt-2 inline-flex items-center text-[10px] font-bold text-red-700 bg-red-50 dark:bg-red-900/30 dark:text-red-400 px-1.5 py-0.5 rounded w-fit">
            ⚠️ Requer atenção
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm flex flex-col justify-between">
          <p className="text-xs text-gray-500 dark:text-gray-400 font-semibold mb-1">Notas Fiscais</p>
          <p className="text-xl font-black text-indigo-600 dark:text-indigo-400">
            {resumo.notasEmitidas} <span className="text-xs font-bold text-gray-400">emitidas</span>
          </p>
          <span className="mt-2 inline-flex items-center text-[10px] font-bold text-indigo-700 bg-indigo-50 dark:bg-indigo-900/30 dark:text-indigo-400 px-1.5 py-0.5 rounded w-fit">
            ✅ 100% regulares
          </span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white dark:bg-slate-800 p-4 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm">
        <div className="w-full xl:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
            <span className="text-gray-400">🔍</span>
          </div>
          <input
            type="text"
            placeholder="Buscar por ID, cliente ou forma..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-gray-900 dark:text-white"
            value={filtroBusca}
            onChange={(e) => setFiltroBusca(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
          <div className="flex bg-gray-100 dark:bg-slate-900 p-1 rounded-xl border border-gray-200 dark:border-slate-700 w-full sm:w-auto overflow-x-auto">
            {['todos', 'pago', 'pendente', 'atrasado'].map((status) => (
              <button
                key={status}
                onClick={() => setFiltroStatus(status)}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-lg text-xs font-bold capitalize transition-all whitespace-nowrap cursor-pointer ${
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
            <div className="hidden sm:flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 border-l border-gray-200 dark:border-slate-700 pl-3">
              <span>Mostrar:</span>
              <select 
                value={itensPorPagina} 
                onChange={(e) => setItensPorPagina(Number(e.target.value))} 
                className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl p-2 focus:ring-indigo-500 outline-none cursor-pointer text-xs"
              >
                <option value={10}>10</option>
                <option value={30}>30</option>
                <option value={50}>50</option>
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Conteúdo Adaptativo: Cards no Mobile / Tabela no Desktop */}
      <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
        {transacoesPaginadas.length === 0 ? (
          <div className="p-8">
            <EmptyState 
              icone={filtroBusca || filtroStatus !== 'todos' ? "🔍" : "🧾"} 
              titulo={filtroBusca || filtroStatus !== 'todos' ? "Nenhuma transação encontrada" : "Nenhuma movimentação"} 
              subtitulo={filtroBusca || filtroStatus !== 'todos' ? "Tente ajustar seus filtros." : "As faturas emitidas aparecerão aqui."} 
            />
          </div>
        ) : (
          <>
            {/* Visualização Mobile: Cards empilhados (Sem scroll horizontal) */}
            <div className="block md:hidden divide-y divide-gray-100 dark:divide-slate-700/50">
              {transacoesPaginadas.map((t) => (
                <div key={t.id} className="p-4 space-y-3 hover:bg-gray-50/50 dark:hover:bg-slate-700/20 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400">{t.id}</span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border ${
                      t.status === 'pago' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50' :
                      t.status === 'pendente' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-800/50' :
                      'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800/50'
                    }`}>
                      {t.status}
                    </span>
                  </div>

                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white text-base">{t.cliente}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Vencimento: {new Date(t.vencimento).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-black text-gray-900 dark:text-white text-base">
                        R$ {t.valor.toFixed(2).replace('.', ',')}
                      </p>
                      <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">{t.forma}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Visualização Desktop: Tabela limpa */}
            <div className="hidden md:block overflow-x-auto min-h-[200px]">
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
                  {transacoesPaginadas.map((t) => (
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
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Paginação */}
        {precisaPaginacao && totalPaginas > 0 && (
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 gap-4">
            <span className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 text-center sm:text-left">
              Mostrando <span className="font-bold text-gray-900 dark:text-white">{transacoesFiltradas.length === 0 ? 0 : indexInicio + 1}</span> até <span className="font-bold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, transacoesFiltradas.length)}</span> de <span className="font-bold text-gray-900 dark:text-white">{transacoesFiltradas.length}</span> transações
            </span>
            
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setPaginaAtual(prev => Math.max(prev - 1, 1))} 
                disabled={paginaAtual === 1} 
                className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-600 text-xs sm:text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm cursor-pointer"
              >
                Anterior
              </button>
              <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 px-2">
                Página {paginaAtual} de {totalPaginas}
              </span>
              <button 
                onClick={() => setPaginaAtual(prev => Math.min(prev + 1, totalPaginas))} 
                disabled={paginaAtual === totalPaginas} 
                className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-600 text-xs sm:text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm cursor-pointer"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
