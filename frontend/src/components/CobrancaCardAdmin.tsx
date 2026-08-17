import { useState } from 'react'
import { MessageSquare, Banknote, Send, Loader2 } from 'lucide-react'
import { Cobranca } from '../types/cobranca'
import CobrancaCard from './CobrancaCard'
import { useToast } from '../contexts/ToastContext'

interface CobrancaCardAdminProps {
  cobranca: Cobranca
  token?: string
  onAtualizar?: () => void
}

export default function CobrancaCardAdmin({ cobranca, token, onAtualizar }: CobrancaCardAdminProps) {
  const [enviandoWhatsapp, setEnviandoWhatsapp] = useState(false)
  const [processandoBaixa, setProcessandoBaixa] = useState(false)
  const { mostrarToast } = useToast()

  const handleReforcarWhatsApp = async () => {
    if (!token) return
    setEnviandoWhatsapp(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/whatsapp/reforcar/${cobranca.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.erro || 'Falha ao enviar mensagem')
      mostrarToast('Mensagem enviada com sucesso pelo WhatsApp!', 'sucesso')
    } catch (err) {
      console.error('[WhatsApp] Erro ao reforçar cobrança:', err)
      mostrarToast('Não foi possível enviar a mensagem. Tente novamente.', 'erro')
    } finally {
      setEnviandoWhatsapp(false)
    }
  }

  const dispararCobrancaWhatsApp = () => {
    const telefone = cobranca.telefone || ''
    const nome = cobranca.nomeCliente || 'Cliente'

    const numeroLimpo = telefone.replace(/\D/g, '')
    const telefoneWhatsApp = numeroLimpo.startsWith('55') ? numeroLimpo : `55${numeroLimpo}`

    if (!telefoneWhatsApp) {
      mostrarToast('O telefone do cliente não está cadastrado.', 'erro')
      return
    }

    const texto = `Olá, ${nome}! Tudo bem?\n\n` +
      `Notamos que a mensalidade da sua Central de Rastreamento está pendente.\n\n` +
      `Para manter o sinal do seu veículo ativo e evitar o bloqueio no sistema, você pode efetuar o pagamento rapidamente via Pix Copia e Cola. Basta copiar o código abaixo e colar no app do seu banco:\n\n` +
      `\`${cobranca.pixCopiaCola || 'Chave Pix não disponível'}\`\n\n` +
      `📄 Se preferir pagar por boleto ou cartão de crédito, acesse o portal seguro:\n${cobranca.checkoutUrl || ''}\n\n` +
      `Se você já efetuou o pagamento nas últimas horas, por favor, desconsidere esta mensagem. Qualquer dúvida, estamos à disposição!`

    const url = `https://wa.me/${telefoneWhatsApp}?text=${encodeURIComponent(texto)}`
    window.open(url, '_blank')
  }

  const handleBaixaManual = async () => {
    const confirmou = window.confirm(
      `⚠️ AÇÃO IRREVERSÍVEL!\n\nVocê está prestes a dar baixa manual nesta cobrança (ID #${cobranca.id}).\nO valor de R$ ${Number(cobranca.valor).toFixed(2).replace('.', ',')} NÃO entrará no seu saldo do Asaas.\n\nDeseja continuar?`
    )

    if (confirmou) {
      setProcessandoBaixa(true)
      const hoje = new Date().toISOString().split('T')[0]

      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/cobrancas/baixa-manual`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            paymentId: cobranca.asaasPaymentId || cobranca.id,
            valor: cobranca.valor,
            dataPagamento: hoje
          })
        })

        const data = await res.json()

        if (res.ok && data.success) {
          window.alert('Sucesso! Cobrança liquidada manualmente.')
          if (onAtualizar) onAtualizar()
        } else {
          window.alert(`Erro! ${data.message || 'Você não tem permissão para isso.'}`)
        }
      } catch (error) {
        window.alert('Erro! Falha ao se comunicar com o servidor.')
      } finally {
        setProcessandoBaixa(false)
      }
    }
  }

  return (
    <div className="relative flex flex-col gap-2">
      <CobrancaCard cobranca={cobranca} token={token} />

      {cobranca.status !== 'PAGA' && (
        <button
          type="button"
          onClick={dispararCobrancaWhatsApp}
          className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold py-2.5 px-4 rounded-xl shadow-xs flex items-center justify-center gap-2 transition-all active:scale-95 text-xs sm:text-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span>Cobrar via WhatsApp</span>
        </button>
      )}

      {(cobranca.status === 'PENDENTE' || cobranca.status === 'ATRASADA') && (
        <div className="absolute -top-3 -right-3 z-30 flex gap-2">
          <button
            type="button"
            onClick={handleBaixaManual}
            disabled={processandoBaixa}
            title="Dar Baixa Manual (Irreversível)"
            className="p-2.5 rounded-full bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white shadow-lg transition-all hover:scale-110 active:scale-95 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            {processandoBaixa ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Banknote className="w-4 h-4 shrink-0" />
            )}
          </button>

          <button
            type="button"
            onClick={handleReforcarWhatsApp}
            disabled={enviandoWhatsapp}
            title={enviandoWhatsapp ? 'Enviando API...' : 'Reforçar via API WhatsApp'}
            className="p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white shadow-lg transition-all hover:scale-110 active:scale-95 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            {enviandoWhatsapp ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Send className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      )}
    </div>
  )
}
