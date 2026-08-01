/**
 * ============================================
 * COMPONENTE: BotaoCobrancaWhatsApp
 * ============================================
 * Botão que dispara WhatsApp para cobrar cliente
 * 
 * USO:
 * <BotaoCobrancaWhatsApp 
 *   cobrancaId={cliente.id}  // ID do cliente (não cobrança)
 *   clienteNome={cliente.nome}
 *   token={token}
 * />
 */
import { useState } from 'react'
import { useToast } from '../contexts/ToastContext'
interface BotaoCobrancaWhatsAppProps {
  cobrancaId: number  // Na verdade é clienteId, mas mantém compatibilidade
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
        const errorData = await response.json()
        throw new Error(errorData.message || 'Falha ao obter dados de cobrança')
      }
      const resultado = await response.json()
      if (!resultado.success) {
        throw new Error(resultado.message || 'Erro ao preparar WhatsApp')
      }
      // 🔧 AJUSTE: o backend agora retorna { cliente, cobranca, pix, boleto, mensagem }
      // em vez de um linkWhatsApp pronto — montamos o link aqui, igual outros
      // componentes do projeto já fazem (ex: CobrancaCard.tsx).
      const { cliente, mensagem } = resultado.data
      const numeroWhatsApp = (cliente?.telefone || '').replace(/\D/g, '')

      if (!numeroWhatsApp) {
        throw new Error('Cliente não possui telefone cadastrado.')
      }

      const linkWhatsApp = `https://wa.me/${numeroWhatsApp}?text=${encodeURIComponent(mensagem)}`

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
      type="button"
      onClick={handleDisparar}
      disabled={carregando}
      className="bg-green-50 text-green-700 text-xs font-semibold px-3 py-2 rounded-lg hover:bg-green-100 transition-colors flex items-center gap-2"
    >
      {carregando ? (
        <>
          <span className="animate-spin">⏳</span> Preparando...
        </>
      ) : (
        <>
          <span>💬</span> WhatsApp
        </>
      )}
    </button>
  )
}
