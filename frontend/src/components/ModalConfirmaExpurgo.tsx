import React, { useState } from 'react'
import {
  AlertTriangle,
  Lock,
  Trash2,
  Loader2,
  CheckCircle2,
  XCircle,
} from 'lucide-react'

interface ModalConfirmaExpurgoProps {
  clienteId: number
  clienteNome: string
  isOpen: boolean
  onClose: () => void
  onExpurgoCompleto?: () => void // Callback após sucesso (pra recarregar lista)
  token: string
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'https://gateway-backend-imperial.onrender.com'

export const ModalConfirmaExpurgo: React.FC<ModalConfirmaExpurgoProps> = ({
  clienteId,
  clienteNome,
  isOpen,
  onClose,
  onExpurgoCompleto,
  token,
}) => {
  const [etapa, setEtapa] = useState<'confirmacao1' | 'confirmacao2' | 'carregando' | 'sucesso' | 'erro'>(
    'confirmacao1'
  )
  const [textoConfirmacao, setTextoConfirmacao] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [erro, setErro] = useState('')

  const handleConfirmacao1 = () => {
    setEtapa('confirmacao2')
    setTextoConfirmacao('')
  }

  const handleConfirmacao2 = async () => {
    if (textoConfirmacao !== 'EXPURGAR') {
      setErro('Você precisa digitar "EXPURGAR" para confirmar.')
      return
    }

    setEtapa('carregando')
    setErro('')

    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}/purge`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      })

      const text = await response.text()
      let data: any = {}
      try {
        data = text ? JSON.parse(text) : {}
      } catch (e) {
        throw new Error(`Resposta inválida do servidor (Status ${response.status})`)
      }

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Erro ao expurgar cliente')
      }

      setEtapa('sucesso')
      setMensagem(data.message || 'Cliente expurgado com sucesso!')

      setTimeout(() => {
        onClose()
        setEtapa('confirmacao1')
        setTextoConfirmacao('')
        onExpurgoCompleto?.()
      }, 2000)
    } catch (err: any) {
      setEtapa('erro')
      setErro(err.message || 'Erro ao expurgar cliente')
    }
  }

  const handleCancelar = () => {
    setEtapa('confirmacao1')
    setTextoConfirmacao('')
    setErro('')
    setMensagem('')
    onClose()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[70] flex items-center justify-center p-4 transition-all">
      <div className="bg-white/90 dark:bg-[#0b0f19]/90 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/60 dark:border-slate-800/80 max-w-md w-full overflow-hidden transition-all">
        
        {/* ========== ETAPA 1: Confirmação Inicial ========== */}
        {etapa === 'confirmacao1' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-rose-100/80 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 mx-auto">
              <AlertTriangle className="w-6 h-6 shrink-0" />
            </div>

            <h2 className="text-lg sm:text-xl font-extrabold text-center text-gray-900 dark:text-white tracking-tight">
              Expurgar Cliente Permanentemente?
            </h2>

            <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 text-center">
              Você está prestes a <strong className="text-gray-900 dark:text-white">DELETAR PERMANENTEMENTE</strong> todos os dados do cliente:
            </p>

            <div className="bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-3.5">
              <p className="font-extrabold text-rose-900 dark:text-rose-300 text-sm">{clienteNome}</p>
              <p className="text-xs font-bold text-rose-700 dark:text-rose-400 mt-0.5">ID: #{clienteId}</p>
            </div>

            <div className="bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 rounded-xl p-3.5 space-y-2">
              <p className="text-xs font-bold text-amber-800 dark:text-amber-300 leading-relaxed">
                <strong>AVISO:</strong> Esta ação é <strong>IRREVERSÍVEL</strong>. Uma vez executada, não será possível recuperar os dados cadastrais do cliente.
              </p>
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 leading-relaxed">
                Sua matrícula e histórico de faturas serão <strong>preservados</strong> para rastreabilidade fiscal.
              </p>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCancelar}
                className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmacao1}
                className="flex-1 px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 shadow-sm shadow-rose-600/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                Sim, Continuar
              </button>
            </div>
          </div>
        )}

        {/* ========== ETAPA 2: Confirmação Dupla (Digite EXPURGAR) ========== */}
        {etapa === 'confirmacao2' && (
          <div className="p-6 space-y-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-rose-100/80 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 mx-auto">
              <Lock className="w-6 h-6 shrink-0" />
            </div>

            <h2 className="text-lg sm:text-xl font-extrabold text-center text-gray-900 dark:text-white tracking-tight">
              Confirmação Final Obrigatória
            </h2>

            <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400 text-center">
              Para confirmar o expurgo, digite <strong className="text-rose-600 dark:text-rose-400">"EXPURGAR"</strong> no campo abaixo:
            </p>

            <input
              type="text"
              value={textoConfirmacao}
              onChange={(e) => {
                setTextoConfirmacao(e.target.value)
                setErro('')
              }}
              placeholder='Digite "EXPURGAR"'
              className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl font-mono font-extrabold text-center text-xs sm:text-sm text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 transition-all"
              autoFocus
            />

            {erro && (
              <div className="bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-3">
                <p className="text-xs font-bold text-rose-800 dark:text-rose-300">{erro}</p>
              </div>
            )}

            <div className="bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-3">
              <p className="text-xs font-bold text-rose-800 dark:text-rose-300 leading-relaxed">
                <strong>ÚLTIMO AVISO:</strong> Após clicar em "Expurgar", não haverá volta. Todos os dados do cliente <strong>{clienteNome}</strong> serão deletados permanentemente.
              </p>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCancelar}
                className="flex-1 px-4 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmacao2}
                disabled={textoConfirmacao !== 'EXPURGAR'}
                className={`flex-1 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 flex items-center justify-center gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                  textoConfirmacao === 'EXPURGAR'
                    ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-600/30'
                    : 'bg-gray-200 dark:bg-slate-800 text-gray-400 dark:text-gray-500 cursor-not-allowed'
                }`}
              >
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Expurgar</span>
              </button>
            </div>
          </div>
        )}

        {/* ========== ETAPA 3: Carregando ========== */}
        {etapa === 'carregando' && (
          <div className="p-8 text-center space-y-3">
            <Loader2 className="w-10 h-10 animate-spin text-indigo-600 dark:text-indigo-400 mx-auto shrink-0" />
            <p className="text-xs sm:text-sm font-extrabold text-gray-700 dark:text-gray-300">
              Expurgando dados do cliente...
            </p>
          </div>
        )}

        {/* ========== ETAPA 4: Sucesso ========== */}
        {etapa === 'sucesso' && (
          <div className="p-8 text-center space-y-3">
            <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto shrink-0" />
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">Expurgo Concluído!</h2>
            <p className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">{mensagem}</p>
            <p className="text-xs font-bold text-gray-400 dark:text-gray-500">Redirecionando...</p>
          </div>
        )}

        {/* ========== ETAPA 5: Erro ========== */}
        {etapa === 'erro' && (
          <div className="p-6 space-y-4">
            <XCircle className="w-12 h-12 text-rose-500 mx-auto shrink-0" />
            <h2 className="text-lg font-extrabold text-rose-900 dark:text-rose-300 text-center">
              Erro ao Expurgar
            </h2>
            <div className="bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200/80 dark:border-rose-900/50 rounded-xl p-3">
              <p className="text-xs font-bold text-rose-800 dark:text-rose-300">{erro}</p>
            </div>
            <button
              type="button"
              onClick={handleCancelar}
              className="w-full px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs sm:text-sm font-extrabold transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
            >
              Fechar
            </button>
          </div>
        )}

      </div>
    </div>
  )
}
