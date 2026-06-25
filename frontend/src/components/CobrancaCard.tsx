import { Cobranca } from '../types'

interface CobrancaCardProps {
  cobranca: Cobranca
  backendUrl: string
}

export default function CobrancaCard({ cobranca, backendUrl }: CobrancaCardProps) {
  const statusColors = {
    PENDENTE: { bg: 'bg-yellow-50', border: 'border-yellow-300', text: 'text-yellow-800', badge: '⏳' },
    PAGA: { bg: 'bg-green-50', border: 'border-green-300', text: 'text-green-800', badge: '✅' },
    ATRASADA: { bg: 'bg-red-50', border: 'border-red-300', text: 'text-red-800', badge: '⚠️' },
    CANCELADA: { bg: 'bg-gray-50', border: 'border-gray-300', text: 'text-gray-800', badge: '❌' },
  }

  const colors = statusColors[cobranca.status] || statusColors.PENDENTE

  const handlePagar = async () => {
    try {
      const response = await fetch(`${backendUrl}/api/gerar-pagamento`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: 1, // Demo
          cobrancaId: cobranca.id,
          valor: cobranca.valor,
          descricao: cobranca.descricao,
        }),
      })

      const data = await response.json()

      if (data.checkoutUrl) {
        window.open(data.checkoutUrl, '_blank')
      } else {
        alert('Erro ao gerar checkout')
      }
    } catch (error) {
      console.error('Erro:', error)
      alert('Erro ao processar pagamento')
    }
  }

  return (
    <div className={`rounded-lg p-6 border-2 ${colors.bg} ${colors.border} transition hover:shadow-lg`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="font-bold text-lg text-gray-800">{cobranca.descricao}</h3>
          <p className="text-sm text-gray-600">Cód: #{cobranca.id}</p>
        </div>
        <span className={`text-2xl ${colors.text}`}>{colors.badge}</span>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Valor:</span>
          <span className="font-bold text-lg text-gray-800">
            R$ {cobranca.valor.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Vencimento:</span>
          <span className={`font-semibold ${colors.text}`}>{cobranca.vencimento}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Status:</span>
          <span className={`px-3 py-1 rounded-full text-sm font-semibold ${colors.bg} ${colors.border} border-2 ${colors.text}`}>
            {cobranca.status === 'PENDENTE' && 'Pendente'}
            {cobranca.status === 'PAGA' && 'Pago'}
            {cobranca.status === 'ATRASADA' && 'Atrasado'}
            {cobranca.status === 'CANCELADA' && 'Cancelado'}
          </span>
        </div>
      </div>

      {cobranca.status === 'PENDENTE' && (
        <button
          onClick={handlePagar}
          className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition"
        >
          💳 Pagar Agora
        </button>
      )}

      {cobranca.status === 'PAGA' && (
        <div className="w-full bg-green-200 text-green-800 font-semibold py-2 rounded-lg text-center">
          ✅ Pagamento Confirmado
        </div>
      )}
    </div>
  )
}
