import { useState, useEffect } from 'react'
import {
  Receipt,
  X,
  ExternalLink,
  Loader2,
  AlertTriangle,
  Inbox,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react'

interface Cobranca {
  id: number
  clienteId: number
  descricao: string | null
  valor: number
  vencimento: string
  status: string
  checkoutUrl: string | null
}

interface HistoricoCobrancasModalProps {
  clienteId: number
  clienteNome: string
  token: string
  onClose: () => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

// Estilização unificada de Badges de Status
function corDoStatus(status: string) {
  switch (status?.toUpperCase()) {
    case 'PAGA':
    case 'RECEIVED':
    case 'CONFIRMED':
      return 'bg-emerald-100/80 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
    case 'ATRASADA':
    case 'OVERDUE':
      return 'bg-rose-100/80 text-rose-800 border-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60'
    case 'CANCELADA':
      return 'bg-gray-100/80 text-gray-700 border-gray-200/80 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700'
    default: // PENDENTE
      return 'bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
  }
}

export default function HistoricoCobrancasModal({
  clienteId,
  clienteNome,
  token,
  onClose,
}: HistoricoCobrancasModalProps) {
  const [cobrancas, setCobrancas] = useState<Cobranca[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    const buscar = async () => {
      setCarregando(true)
      setErro('')
      try {
        const response = await fetch(`${BACKEND_URL}/api/cobrancas/${clienteId}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!response.ok) throw new Error('Falha ao carregar cobranças')
        const data = await response.json()
        setCobrancas(data.data || [])
      } catch (err) {
        console.error('Erro ao buscar cobranças:', err)
        setErro('Não foi possível carregar o histórico deste cliente.')
      } finally {
        setCarregando(false)
      }
    }
    buscar()
  }, [clienteId, token])

  const totalPago = cobrancas
    .filter((c) => c.status === 'PAGA' || c.status === 'RECEIVED' || c.status === 'CONFIRMED')
    .reduce((soma, c) => soma + Number(c.valor), 0)

  const totalEmAberto = cobrancas
    .filter((c) => c.status === 'PENDENTE' || c.status === 'ATRASADA' || c.status === 'OVERDUE')
    .reduce((soma, c) => soma + Number(c.valor), 0)

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
      <div className="bg-white/90 dark:bg-[#0b0f19]/90 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/60 dark:border-slate-800/80 w-full max-w-2xl max-h-[85vh] flex flex-col overflow-hidden">
        
        {/* Cabeçalho */}
        <div className="flex items-center justify-between p-5 sm:p-6 border-b border-gray-100 dark:border-slate-800/80">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
              <Receipt className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Histórico de Cobranças</span>
            </h3>
            <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-0.5">
              Cliente: <strong className="text-gray-800 dark:text-gray-200">{clienteNome}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-1 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            aria-label="Fechar"
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Resumo Rápido */}
        {!carregando && !erro && cobrancas.length > 0 && (
          <div className="grid grid-cols-2 gap-3.5 p-5 sm:p-6 pb-0">
            <div className="bg-emerald-50/60 dark:bg-emerald-950/30 backdrop-blur-md border border-emerald-200/80 dark:border-emerald-900/50 rounded-2xl p-4 shadow-xs">
              <p className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>Total Pago</span>
              </p>
              <p className="text-lg sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight">
                R$ {totalPago.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>

            <div className="bg-amber-50/60 dark:bg-amber-950/30 backdrop-blur-md border border-amber-200/80 dark:border-amber-900/50 rounded-2xl p-4 shadow-xs">
              <p className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>Em Aberto</span>
              </p>
              <p className="text-lg sm:text-2xl font-black text-amber-600 dark:text-amber-400 tracking-tight">
                R$ {totalEmAberto.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        )}

        {/* Lista de Faturas */}
        <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-3">
          {carregando ? (
            <div className="py-12 text-center text-xs sm:text-sm font-bold text-gray-500 dark:text-gray-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
              <span>Carregando histórico...</span>
            </div>
          ) : erro ? (
            <div className="p-4 bg-rose-50/80 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/50 rounded-2xl text-rose-800 dark:text-rose-300 text-xs sm:text-sm font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{erro}</span>
            </div>
          ) : cobrancas.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <Inbox className="w-10 h-10 text-gray-400 dark:text-gray-500 mx-auto" />
              <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm font-medium">
                Nenhuma cobrança encontrada para este cliente ainda.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {cobrancas.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl p-3.5 hover:bg-gray-100/50 dark:hover:bg-slate-800/40 transition-all"
                >
                  <div>
                    <p className="text-xs sm:text-sm font-extrabold text-gray-900 dark:text-white">
                      {c.descricao || 'Mensalidade'}
                    </p>
                    <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400 mt-0.5">
                      Vencimento: {new Date(c.vencimento).toLocaleDateString('pt-BR', { timeZone: 'UTC' })}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-xs sm:text-sm font-black text-gray-900 dark:text-white">
                      R$ {Number(c.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>

                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${corDoStatus(c.status)}`}>
                      {c.status}
                    </span>

                    {c.checkoutUrl && (
                      <a
                        href={c.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 hover:underline active:scale-95 transition-all flex items-center gap-1"
                      >
                        <span>Ver link</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="p-4 bg-slate-50/50 dark:bg-slate-900/50 border-t border-gray-100 dark:border-slate-800/80 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold text-gray-700 dark:text-gray-300 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
          >
            Fechar
          </button>
        </div>

      </div>
    </div>
  )
}
