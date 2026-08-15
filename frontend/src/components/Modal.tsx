import { ReactNode, useEffect } from 'react'

interface ModalProps {
  aberto: boolean
  onFechar: () => void
  children: ReactNode
}

export default function Modal({ aberto, onFechar, children }: ModalProps) {
  // Trava a rolagem da página enquanto o modal estiver aberto
  useEffect(() => {
    if (aberto) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [aberto])

  if (!aberto) return null

  return (
    <div
      onClick={onFechar}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4 transition-all animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 border border-gray-100 dark:border-slate-800 transition-all"
      >
        {children}
      </div>
    </div>
  )
}
