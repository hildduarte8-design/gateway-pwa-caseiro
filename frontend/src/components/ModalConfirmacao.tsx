import React from 'react'
import { AlertTriangle, Trash2, Loader2 } from 'lucide-react'

interface ModalConfirmacaoProps {
  aberto: boolean
  titulo: string
  mensagem: string
  itemNome?: string
  carregando?: boolean
  onConfirmar: () => void
  onCancelar: () => void
}

export const ModalConfirmacao: React.FC<ModalConfirmacaoProps> = ({
  aberto,
  titulo,
  mensagem,
  itemNome,
  carregando = false,
  onConfirmar,
  onCancelar,
}) => {
  if (!aberto) return null

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in"
      onClick={onCancelar}
    >
      <div
        className="bg-white dark:bg-[#0b0f19] w-full max-w-md rounded-2xl shadow-2xl p-5 sm:p-6 border border-gray-200 dark:border-slate-800 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className="p-3 bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 rounded-2xl shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-gray-900 dark:text-white tracking-tight">
              {titulo}
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-0.5">
              {mensagem}
            </p>
          </div>
        </div>

        {itemNome && (
          <div className="p-3 bg-gray-50 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-center">
            <span className="text-xs font-bold text-gray-900 dark:text-white">
              "{itemNome}"
            </span>
          </div>
        )}

        <div className="flex gap-2 pt-2 border-t border-gray-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={onCancelar}
            disabled={carregando}
            className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 transition-all active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirmar}
            disabled={carregando}
            className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs bg-rose-600 hover:bg-rose-700 text-white transition-all active:scale-95 shadow-sm shadow-rose-600/30 cursor-pointer flex justify-center items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
          >
            {carregando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Excluindo...</span>
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4 shrink-0" />
                <span>Excluir</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  )
}
