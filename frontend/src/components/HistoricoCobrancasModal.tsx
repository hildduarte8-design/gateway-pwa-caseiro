/**
 * ============================================
 * COMPONENTE: HistoricoCobrancasModal
 * ============================================
 * Modal que mostra o histórico de cobranças de um cliente
 * (pago, pendente, atrasado) dentro do painel admin.
 *
 * USO:
 * <HistoricoCobrancasModal
 *   clienteId={cliente.id}
 *   clienteNome={cliente.nome}
 *   token={token}
 *   onClose={() => setHistoricoCliente(null)}
 * />
 */
import { useState, useEffect } from 'react'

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

function corDoStatus(status: string) {
  switch (status) {
    case 'PAGA':
      return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
    case 'ATRASADA':
      return 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
    case 'CANCELADA':
      return 'bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-gray-400'
    default: // PENDENTE
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
  }
}

export default function HistoricoCobrancasModal({ clienteId, clienteNome, token, onClose }: HistoricoCobrancasModalProps) {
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

  const totalPago = cobrancas.filter(c => c.status === 'PAGA').reduce((soma, c) => soma + Number(c.valor), 0)
  const totalEmAberto = cobrancas.filter(c => c.status === 'PENDENTE' || c.status === 'ATRASADA').reduce((soma, c) => soma + Number(c.valor), 0)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl w-full max-w-2xl max-h-[85vh] flex flex-col border border-gray-100 dark:border-slate-800">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-bold text-gray-800 dark:text-white">Histórico de Cobranças</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">{clienteNome}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 dark:hover:text-white text-2xl leading-none transition-colors"
            aria-label="Fechar"
          >
            ×
          </button>
        </div>

        {/* Resumo rápido */}
        {!carregando && !erro && cobrancas.length > 0 && (
          <div className="grid grid-cols-2 gap-3 p-5 pb-0">
            <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-3">
              <p className="text-xs text-green-700 dark:text-green-400 font-semibold">Total Pago</p>
              <p className="text-lg font-black text-green-700 dark:text-green-400">
                R$ {totalPago.toFixed(2).replace('.', ',')}
              </p>
            </div>
            <div className="bg-orange-50 dark:bg-orange-900/20 rounded-xl p-3">
              <p className="text-xs text-orange-700 dark:text-orange-400 font-semibold">Em Aberto</p>
              <p className="text-lg font-black text-orange-700 dark:text-orange-400">
                R$ {totalEmAberto.toFixed(2).replace('.', ',')}
              </p>
            </div>
          </div>
        )}

        {/* Lista */}
        <div className="p-5 overflow-y-auto flex-1">
          {carregando ? (
            <p className="text-gray-500 text-sm">Carregando...</p>
          ) : erro ? (
            <p className="text-red-600 text-sm">{erro}</p>
          ) : cobrancas.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-2">📭</div>
              <p className="text-gray-500 dark:text-gray-400 text-sm">Nenhuma cobrança encontrada para este cliente ainda.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {cobrancas.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between border border-gray-100 dark:border-slate-800 rounded-lg p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-gray-800 dark:text-white">
                      {c.descricao || 'Mensalidade'}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Vencimento: {new Date(c.vencimento).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-bold text-gray-700 dark:text-gray-200">
                      R$ {Number(c.valor).toFixed(2).replace('.', ',')}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${corDoStatus(c.status)}`}>
                      {c.status}
                    </span>
                    {c.checkoutUrl && (
                      <a
                        href={c.checkoutUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        Ver link
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}