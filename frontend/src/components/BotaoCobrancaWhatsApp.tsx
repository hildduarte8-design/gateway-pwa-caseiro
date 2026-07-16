/**
 * ============================================
 * COMPONENTE: BotaoCobrancaWhatsApp
 * ============================================
 * Botão que dispara WhatsApp para cobrar cliente atrasado
 * 
 * USO:
 * <BotaoCobrancaWhatsApp 
 *   cobrancaId={cliente.cobranca.id}
 *   clienteNome={cliente.nome}
 *   token={token}
 * />
 */

import { useState } from 'react'
import { useToast } from '../contexts/ToastContext'

interface BotaoCobrancaWhatsAppProps {
  cobrancaId: number
  clienteNome: string
  token: string
  onSucesso?: () => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function BotaoCobrancaWhatsApp({
  cobrancaId,
  clienteNome,
  token,
  onSucesso,
}: BotaoCobrancaWhatsAppProps) {
  const { mostrarToast } = useToast()
  const [carregando, setCarregando] = useState(false)

  const handleDisparar = async () => {
    setCarregando(true)

    try {
      // 1. Buscar dados formatados do backend
      const response = await fetch(
        `${BACKEND_URL}/api/admin/cobranca/${cobrancaId}/whatsapp`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      )

      if (!response.ok) {
        throw new Error('Falha ao obter dados de cobrança')
      }

      const resultado = await response.json()

      if (!resultado.success) {
        throw new Error(resultado.message || 'Erro ao preparar WhatsApp')
      }

      const { linkWhatsApp } = resultado.data

      // 2. Abrir WhatsApp
      window.open(linkWhatsApp, '_blank')

      mostrarToast(
        `WhatsApp aberto para ${clienteNome}! Revise a mensagem antes de enviar.`,
        'sucesso'
      )

      if (onSucesso) {
        onSucesso()
      }
    } catch (err: any) {
      console.error('[BotaoCobrancaWhatsApp] Erro:', err)
      mostrarToast(
        `Erro: ${err.message || 'Falha ao preparar WhatsApp'}`,
        'erro'
      )
    } finally {
      setCarregando(false)
    }
  }

  return (
    <button
      onClick={handleDisparar}
      disabled={carregando}
      className="bg-green-500 hover:bg-green-600 disabled:bg-green-400 text-white text-sm font-bold px-3 py-2 rounded-lg transition-colors flex items-center gap-2"
    >
      {carregando ? (
        <>
          <span className="animate-spin">⏳</span> Preparando...
        </>
      ) : (
        <>
          <span>💬</span> Cobrar via WhatsApp
        </>
      )}
    </button>
  )
}