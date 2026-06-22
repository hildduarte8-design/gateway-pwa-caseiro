import React, { useState } from 'react'
import { Cobranca } from '../types'

interface CobrancaCardProps {
  cobranca: Cobranca
  backendUrl: string
}

export default function CobrancaCard({ cobranca, backendUrl }: CobrancaCardProps) {
  const [gerando, setGerando] = useState(false)

  const handlePagar = async () => {
    setGerando(true)
    try {
      const response = await fetch(`${backendUrl}/api/gerar-pagamento`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      })
      const data = await response.json()
      if (data.sandbox_init_point) {
        window.location.href = data.sandbox_init_point
      }
    } catch (err) {
      console.error('Erro:', err)
      alert('Erro ao gerar pagamento')
    } finally {
      setGerando(false)
    }
  }

  const statusCorMap = {
    PENDENTE: { bg: 'bg-red-100', text: 'text-red-800', label: 'Pendente' },
    PAGA: { bg: 'bg-green-100', text: 'text-green-800', label: 'Paga' }
  }

  const statusCor = statusCorMap[cobranca.status]

  return (
    <div className="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition transform hover:scale-105">
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 p-4 text-white">
        <h3 className="font-bold text-lg">Fatura #{cobranca.id}</h3>
        <p className="text-sm opacity-90">{cobranca.descricao}</p>
      </div>

      <div className="p-6">
        <div className="mb-4">
          <p className="text-gray-600 text-sm">Valor a pagar</p>
          <p className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600">
            R$ {cobranca.valor.toFixed(2)}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4 pb-4 border-b border-gray-200">
          <div>
            <p className="text-gray-600 text-xs">Vencimento</p>
            <p className="font-semibold text-gray-800">{cobranca.vencimento}</p>
          </div>
          <div>
            <p className="text-gray-600 text-xs">Status</p>
            <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${statusCor.bg} ${statusCor.text}`}>
              {statusCor.label}
            </span>
          </div>
        </div>

        <button
          onClick={handlePagar}
          disabled={gerando}
          className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition disabled:opacity-50"
        >
          {gerando ? '⏳ Gerando...' : '💳 Pagar Agora'}
        </button>
      </div>
    </div>
  )
}
