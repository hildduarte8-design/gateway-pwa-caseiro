import { useState } from 'react'
import { formatarValor, converterValorParaBackend } from '../utils/formatters'

interface ModalReativarAssinaturaProps {
  clienteId: number
  clienteNome: string
  diaAtual: number | null
  valorAtual?: number | string | null
  token: string
  onReativar: () => void
  onFechar: () => void
  loading: boolean
}

export default function ModalReativarAssinatura({
  clienteId,
  clienteNome,
  diaAtual,
  valorAtual,
  token,
  onReativar,
  onFechar,
  loading,
}: ModalReativarAssinaturaProps) {
  const [diaVencimento, setDiaVencimento] = useState(diaAtual || 28)
  const [valorMensalidade, setValorMensalidade] = useState(
    valorAtual ? formatarValor(String(valorAtual)) : ''
  )
  const [erro, setErro] = useState<string | null>(null)

  const handleReativar = async () => {
    setErro(null)

    if (!diaVencimento || diaVencimento < 1 || diaVencimento > 28) {
      setErro('Escolha um dia entre 1 e 28.')
      return
    }

    try {
      const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

      const body: { diaVencimento: number; valorMensalidade?: number } = { diaVencimento }
      if (valorMensalidade.trim() !== '') {
        body.valorMensalidade = converterValorParaBackend(valorMensalidade)
      }

      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}/reativar-assinatura`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      })
      const data = await response.json()
      if (!response.ok) {
        setErro(data.message || 'Erro ao reativar assinatura.')
        return
      }
      // Sucesso!
      onReativar()
      onFechar()
    } catch (err: any) {
      setErro(err.message || 'Erro ao reativar assinatura.')
    }
  }

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/50 z-50">
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-6 max-w-md w-full mx-4">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
          Reativar Cobrança
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Reativar a assinatura recorrente de {clienteNome}. Escolha o novo dia de vencimento e, se quiser, ajuste o valor da mensalidade:
        </p>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Dia de vencimento (1-28)
          </label>
          <input
            type="number"
            min={1}
            max={28}
            value={diaVencimento}
            onChange={(e) => setDiaVencimento(Number(e.target.value))}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoFocus
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Valor da mensalidade (R$) — opcional
          </label>
          <input
            type="text"
            value={valorMensalidade}
            onChange={(e) => setValorMensalidade(formatarValor(e.target.value))}
            placeholder="Deixe em branco pra manter o valor atual"
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {erro && (
          <div className="mb-4 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-700 dark:text-red-400">{erro}</p>
          </div>
        )}

        <div className="flex gap-3 justify-end">
          <button
            onClick={onFechar}
            disabled={loading}
            className="px-4 py-2 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            onClick={handleReativar}
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center gap-2"
          >
            {loading ? '⏳ Processando...' : '✅ Reativar'}
          </button>
        </div>
      </div>
    </div>
  )
}
