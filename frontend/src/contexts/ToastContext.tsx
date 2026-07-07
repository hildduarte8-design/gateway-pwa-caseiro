import { createContext, useContext, useState, useCallback, ReactNode } from 'react'

type ToastTipo = 'sucesso' | 'erro' | 'info'

interface Toast {
  id: number
  mensagem: string
  tipo: ToastTipo
  acaoLabel?: string
  onAcao?: () => void
  persistente?: boolean
}

// 👉 Opções extras, todas opcionais — chamadas antigas como
// mostrarToast('Salvo!', 'sucesso') continuam funcionando sem mudar nada.
interface ToastOpcoes {
  acaoLabel?: string
  onAcao?: () => void
  // Se true, o toast não some sozinho depois de DURACAO_TOAST — só fecha
  // no X ou quando o botão de ação (onAcao) é clicado. Útil pra avisos
  // que o usuário não pode perder de vista, como "tem versão nova".
  persistente?: boolean
}

interface ToastContextValor {
  mostrarToast: (mensagem: string, tipo?: ToastTipo, opcoes?: ToastOpcoes) => void
}

const ToastContext = createContext<ToastContextValor | undefined>(undefined)

// 👉 Quanto tempo (em ms) cada toast fica visível antes de sumir sozinho
const DURACAO_TOAST = 4000

// 👉 Configuração visual de cada tipo de toast
const estiloPorTipo: Record<ToastTipo, { bg: string; borda: string; icone: string }> = {
  sucesso: { bg: 'bg-green-600', borda: 'border-green-700', icone: '✅' },
  erro: { bg: 'bg-red-600', borda: 'border-red-700', icone: '⚠️' },
  info: { bg: 'bg-indigo-600', borda: 'border-indigo-700', icone: 'ℹ️' },
}

let proximoId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const removerToast = useCallback((id: number) => {
    setToasts((atual) => atual.filter((t) => t.id !== id))
  }, [])

  const mostrarToast = useCallback(
    (mensagem: string, tipo: ToastTipo = 'info', opcoes?: ToastOpcoes) => {
      const id = proximoId++
      setToasts((atual) => [
        ...atual,
        {
          id,
          mensagem,
          tipo,
          acaoLabel: opcoes?.acaoLabel,
          onAcao: opcoes?.onAcao,
          persistente: opcoes?.persistente,
        },
      ])

      if (!opcoes?.persistente) {
        setTimeout(() => removerToast(id), DURACAO_TOAST)
      }
    },
    [removerToast]
  )

  return (
    <ToastContext.Provider value={{ mostrarToast }}>
      {children}
      {/* 👉 Container fixo no topo da tela, empilhando os toasts ativos */}
      <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] flex flex-col gap-2 w-[90%] max-w-sm pointer-events-none">
        {toasts.map((toast) => {
          const estilo = estiloPorTipo[toast.tipo]
          return (
            <div
              key={toast.id}
              role="status"
              className={`${estilo.bg} ${estilo.borda} border-2 text-white rounded-lg shadow-lg px-4 py-3 flex items-start gap-2 pointer-events-auto animate-[toast-entrar_0.25s_ease-out]`}
            >
              <span className="text-lg leading-none">{estilo.icone}</span>
              <div className="flex-1">
                <p className="text-sm font-semibold">{toast.mensagem}</p>
                {toast.acaoLabel && toast.onAcao && (
                  <button
                    onClick={() => {
                      toast.onAcao?.()
                      removerToast(toast.id)
                    }}
                    className="mt-1.5 text-xs font-bold underline underline-offset-2 hover:no-underline"
                  >
                    {toast.acaoLabel}
                  </button>
                )}
              </div>
              <button
                onClick={() => removerToast(toast.id)}
                className="text-white/80 hover:text-white text-sm leading-none ml-1"
                aria-label="Fechar aviso"
              >
                ✕
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

// 👉 Hook usado em qualquer componente para disparar um toast:
// const { mostrarToast } = useToast()
// mostrarToast('Salvo com sucesso!', 'sucesso')
// mostrarToast('Tem versão nova!', 'info', { persistente: true, acaoLabel: 'Atualizar', onAcao: () => location.reload() })
export function useToast() {
  const contexto = useContext(ToastContext)
  if (!contexto) {
    throw new Error('useToast precisa ser usado dentro de um <ToastProvider>')
  }
  return contexto
}
