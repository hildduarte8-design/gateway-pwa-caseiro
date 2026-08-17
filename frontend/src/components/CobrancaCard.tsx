import { THEME } from '../config/theme'
import { useState, useEffect } from 'react'
import {
  CreditCard,
  Link as LinkIcon,
  MessageCircle,
  FileText,
  Share2,
  Download,
  Loader2,
} from 'lucide-react'
import { Cobranca } from '../types/cobranca'
import jsPDF from 'jspdf'
import { useToast } from '../contexts/ToastContext'

interface CobrancaCardProps {
  cobranca: Cobranca
  token?: string
  telefoneCliente?: string
}

export default function CobrancaCard({ cobranca, token, telefoneCliente }: CobrancaCardProps) {
  const [gerandoLink, setGerandoLink] = useState(false)
  const { mostrarToast } = useToast()
  const [animarCheck, setAnimarCheck] = useState(false)

  const [modalReciboAberto, setModalReciboAberto] = useState(false)

  useEffect(() => {
    if (cobranca.status === 'PAGA') {
      const timer = setTimeout(() => setAnimarCheck(true), 150)
      return () => clearTimeout(timer)
    }
    return () => {}
  }, [cobranca.status])

  const statusConfig = {
    PENDENTE: {
      bg: 'bg-amber-50/90 dark:bg-amber-950/30',
      border: 'border-amber-200/80 dark:border-amber-900/50',
      text: 'text-amber-900 dark:text-amber-300',
      badge: 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300',
      label: 'Pendente',
    },
    PAGA: {
      bg: 'bg-emerald-50/90 dark:bg-emerald-950/30',
      border: 'border-emerald-200/80 dark:border-emerald-900/50',
      text: 'text-emerald-900 dark:text-emerald-300',
      badge: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-300',
      label: 'Paga',
    },
    ATRASADA: {
      bg: 'bg-rose-50/90 dark:bg-rose-950/30',
      border: 'border-rose-200/80 dark:border-rose-900/50',
      text: 'text-rose-900 dark:text-rose-300',
      badge: 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-300',
      label: 'Atrasada',
    },
    CANCELADA: {
      bg: 'bg-gray-50/90 dark:bg-slate-800/60',
      border: 'border-gray-200/80 dark:border-slate-700/50',
      text: 'text-gray-800 dark:text-gray-300',
      badge: 'bg-gray-200/80 dark:bg-slate-700 text-gray-800 dark:text-gray-300',
      label: 'Cancelada',
    },
  }
  const config = statusConfig[cobranca.status] || statusConfig.PENDENTE

  const gerarReciboPDF = () => {
    const doc = new jsPDF()
    doc.setFontSize(22)
    doc.setTextColor(79, 70, 229)
    doc.text(THEME.appName, 20, 30)
    doc.setFontSize(12)
    doc.setTextColor(100, 100, 100)
    doc.text('Recibo de Pagamento de Serviços', 20, 40)
    doc.line(20, 45, 190, 45)
    doc.setFontSize(14)
    doc.setTextColor(0, 0, 0)
    doc.text(`Fatura Nº: #${cobranca.id}`, 20, 60)
    doc.text(`Descrição: ${cobranca.descricao}`, 20, 70)
    doc.text(`Data de Vencimento: ${new Date(cobranca.vencimento).toLocaleDateString('pt-BR')}`, 20, 80)
    doc.setFontSize(16)
    doc.setFont('helvetica', 'bold')
    doc.text(`Valor Pago: R$ ${Number(cobranca.valor).toFixed(2).replace('.', ',')}`, 20, 100)
    doc.setFontSize(10)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(150, 150, 150)
    doc.text(`Documento gerado eletronicamente em ${new Date().toLocaleString('pt-BR')}`, 20, 130)
    doc.text('Obrigado pela confiança!', 20, 138)
    doc.save(`Recibo_Fatura_${cobranca.id}.pdf`)
  }

  const handleCompartilhar = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Recibo de Pagamento',
          text: `Comprovante de pagamento da fatura #${cobranca.id} - ${cobranca.descricao} no valor de R$ ${Number(cobranca.valor).toFixed(2).replace('.', ',')}.`,
        })
      } catch (err) {
        console.error('Erro ao compartilhar:', err)
      }
    } else {
      mostrarToast('O compartilhamento nativo não é suportado no seu navegador.', 'info')
    }
  }

  const handleGerarLinkPagamento = async () => {
    if (!token) return
    setGerandoLink(true)
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/gerar-pagamento`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerId: cobranca.clienteId,
          cobrancaId: cobranca.id,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.message || 'Falha ao gerar link')

      mostrarToast('Link gerado com sucesso! Redirecionando...', 'sucesso')
      window.open(data.checkoutUrl, '_blank')
    } catch (err) {
      console.error('[Gerar Link]', err)
      mostrarToast('Erro ao gerar link de pagamento.', 'erro')
    } finally {
      setGerandoLink(false)
    }
  }

  const dispararWhatsApp = () => {
    if (!telefoneCliente) {
      mostrarToast('Número de telefone do cliente não encontrado.', 'erro')
      return
    }

    let numero = telefoneCliente.replace(/[\s\(\)\-]/g, '')

    if (!numero.startsWith('55')) {
      if (numero.startsWith('0')) {
        numero = numero.substring(1)
      }
      numero = '55' + numero
    }

    if (numero.length < 12) {
      mostrarToast('Número de telefone inválido.', 'erro')
      return
    }

    const valor = `R$ ${Number(cobranca.valor).toFixed(2).replace('.', ',')}`
    const vencimento = new Date(cobranca.vencimento).toLocaleDateString('pt-BR')

    const mensagem = `
Olá! 👋

Recebi sua solicitação de cobrança.

📋 *Detalhes da Fatura:*
• Descrição: ${cobranca.descricao}
• Valor: ${valor}
• Vencimento: ${vencimento}
• Número da fatura: #${cobranca.id}

🔗 *Clique para pagar:*
${cobranca.checkoutUrl || 'Link disponível no painel'}

Qualquer dúvida, estou à disposição!
`.trim()

    const mensagemCodificada = encodeURIComponent(mensagem)
    const urlWhatsApp = `https://wa.me/${numero}?text=${mensagemCodificada}`

    window.open(urlWhatsApp, '_blank')
    mostrarToast('WhatsApp aberto! Revise a mensagem antes de enviar.', 'sucesso')
  }

  return (
    <>
      <div className={`relative z-0 rounded-2xl p-5 border ${config.bg} ${config.border} transition-all duration-300 hover:shadow-md flex flex-col h-full overflow-hidden`}>
        {cobranca.status === 'ATRASADA' && (
          <div
            className="absolute inset-0 rounded-2xl border-2 border-rose-500/80 animate-pulse pointer-events-none z-10"
            style={{ transform: 'translateZ(0)', isolation: 'isolate' }}
          />
        )}

        <div className="flex justify-between items-start mb-4 z-20">
          <div className="pr-2 min-w-0 flex-1">
            <h3 className={`font-extrabold text-base sm:text-lg mb-1 leading-snug truncate ${config.text} transition-colors`}>
              {cobranca.descricao}
            </h3>
            <p className={`text-xs font-semibold opacity-85 transition-colors ${config.text}`}>
              Vence em: {new Date(cobranca.vencimento).toLocaleDateString('pt-BR')}
            </p>
          </div>

          <span className={`px-2.5 py-1 rounded-full text-xs font-extrabold shrink-0 ${config.badge} transition-colors flex items-center gap-1`}>
            {cobranca.status === 'PAGA' && (
              <svg
                className={`w-3.5 h-3.5 stroke-[3] transition-all duration-700 ease-out transform ${
                  animarCheck ? 'scale-100 opacity-100 rotate-0' : 'scale-0 opacity-0 -rotate-45'
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
            {config.label}
          </span>
        </div>

        <div className="mt-2 mb-6 flex-grow z-20">
          <p className={`text-2xl sm:text-3xl font-black tracking-tight ${config.text} transition-colors`}>
            R$ {Number(cobranca.valor).toFixed(2).replace('.', ',')}
          </p>
        </div>

        <div className="mt-auto flex flex-col gap-2 z-20">
          {/* Se TEM checkoutUrl, exibe "Pagar Agora" */}
          {(cobranca.status === 'PENDENTE' || cobranca.status === 'ATRASADA') && cobranca.checkoutUrl && (
            <button
              type="button"
              onClick={() => window.open(cobranca.checkoutUrl, '_blank')}
              className="w-full bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold text-xs py-3 px-4 rounded-xl transition-all cursor-pointer shadow-sm shadow-indigo-600/30 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              <span>Pagar Agora</span>
            </button>
          )}

          {/* Se NÃO TEM checkoutUrl, exibe "Gerar Link de Pagamento" */}
          {(cobranca.status === 'PENDENTE' || cobranca.status === 'ATRASADA') && !cobranca.checkoutUrl && (
            <button
              type="button"
              onClick={handleGerarLinkPagamento}
              disabled={gerandoLink}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 active:scale-[0.98] text-white font-bold text-xs py-3 px-4 rounded-xl transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              {gerandoLink ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>Gerando...</span>
                </>
              ) : (
                <>
                  <LinkIcon className="w-4 h-4 shrink-0" />
                  <span>Gerar Link de Pagamento</span>
                </>
              )}
            </button>
          )}

          {/* Botão de WhatsApp */}
          {(cobranca.status === 'PENDENTE' || cobranca.status === 'ATRASADA') && telefoneCliente && (
            <button
              type="button"
              onClick={dispararWhatsApp}
              className="w-full bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold text-xs py-3 px-4 rounded-xl transition-all cursor-pointer shadow-sm flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Cobrar via WhatsApp</span>
            </button>
          )}

          {cobranca.status === 'PENDENTE' && (
            <button
              type="button"
              onClick={() => setModalReciboAberto(true)}
              className="w-full bg-gray-700 hover:bg-gray-800 dark:bg-slate-800 dark:hover:bg-slate-700/80 active:scale-[0.98] text-white font-bold text-xs py-3 px-4 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span>Ver Recibo</span>
            </button>
          )}
        </div>
      </div>

      {/* ============ MODAL RECIBO ============ */}
      {modalReciboAberto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div
            className="bg-gray-100 dark:bg-slate-900 w-full max-w-sm rounded-2xl shadow-2xl overflow-hidden flex flex-col border border-gray-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white dark:bg-slate-800 m-3 p-6 rounded-xl shadow-xs border border-gray-200 dark:border-slate-700 relative">
              <div className="absolute -top-1 left-0 right-0 h-2 bg-repeat-x flex justify-around">
                {[...Array(15)].map((_, i) => (
                  <div key={i} className="w-2 h-2 rounded-full bg-gray-100 dark:bg-slate-900 -mt-1" />
                ))}
              </div>

              <div className="text-center mb-6 pt-2">
                <span className="text-3xl mb-2 block select-none" role="img" aria-label="Logo da Marca">👑</span>
                <h3 className="font-black text-gray-900 dark:text-white uppercase tracking-widest text-xs">{THEME.appName}</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">CNPJ: 00.000.000/0001-00</p>
              </div>

              <div className="border-t-2 border-dashed border-gray-300 dark:border-slate-600 my-4" />

              <div className="space-y-3 font-mono text-xs text-gray-700 dark:text-gray-300">
                <div className="flex justify-between">
                  <span>DATA:</span>
                  <span>{new Date().toLocaleDateString('pt-BR')}</span>
                </div>
                <div className="flex justify-between">
                  <span>FATURA:</span>
                  <span>#{cobranca.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>STATUS:</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">PAGO</span>
                </div>

                <div className="border-t-2 border-dashed border-gray-300 dark:border-slate-600 my-4" />

                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 dark:text-gray-400 text-xs">DESCRIÇÃO</span>
                  <span className="font-bold">{cobranca.descricao}</span>
                </div>
              </div>

              <div className="border-t-2 border-dashed border-gray-300 dark:border-slate-600 my-4" />

              <div className="flex justify-between items-end font-mono">
                <span className="font-bold text-xs text-gray-900 dark:text-white">TOTAL PAGO</span>
                <span className="text-xl font-black text-gray-900 dark:text-white">
                  R$ {Number(cobranca.valor).toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>

            <div className="px-3 pb-3 flex gap-2">
              <button
                type="button"
                onClick={() => setModalReciboAberto(false)}
                className="flex-1 py-2.5 px-3 rounded-xl font-bold text-xs bg-gray-200 dark:bg-slate-800 text-gray-700 dark:text-white hover:bg-gray-300 dark:hover:bg-slate-700 transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={handleCompartilhar}
                className="flex-1 py-2.5 px-2 rounded-xl font-bold bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 dark:hover:bg-indigo-900/60 transition-all text-xs active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 flex items-center justify-center gap-1.5"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>Compartilhar</span>
              </button>
              <button
                type="button"
                onClick={gerarReciboPDF}
                className="flex-1 py-2.5 px-3 rounded-xl font-bold text-xs bg-emerald-600 hover:bg-emerald-700 text-white transition-all active:scale-95 cursor-pointer flex justify-center gap-1.5 items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>Baixar PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
