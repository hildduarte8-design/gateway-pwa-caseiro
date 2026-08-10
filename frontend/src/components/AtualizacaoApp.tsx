import { useRegisterSW } from 'virtual:pwa-register/react'

export function AtualizacaoApp() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegistered(r) {
      // Verifica atualizações a cada 1 hora automaticamente em segundo plano
      if (r) {
        setInterval(() => {
          r.update()
        }, 60 * 60 * 1000)
      }
    },
    onRegisterError(error) {
      console.error('Erro ao registrar Service Worker:', error)
    },
  })

  if (!needRefresh) return null

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-md bg-slate-900 dark:bg-slate-900 border border-indigo-500/30 text-white p-4 rounded-2xl shadow-2xl flex items-center gap-4 animate-bounce-subtle">
      <div className="p-3 bg-indigo-600/20 text-indigo-400 rounded-xl text-xl shrink-0">
        👑
      </div>
      <div className="flex-1">
        <h4 className="font-bold text-sm text-white">Nova versão disponível!</h4>
        <p className="text-xs text-slate-400 mt-0.5">
          Uma atualização real foi lançada para o império. Toque para atualizar sem perder sua sessão.
        </p>
      </div>
      <div className="flex flex-col gap-1.5 shrink-0">
        <button
          onClick={() => updateServiceWorker(true)}
          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-colors shadow-sm"
        >
          Atualizar
        </button>
        <button
          onClick={() => setNeedRefresh(false)}
          className="px-3 py-1 text-slate-400 hover:text-white text-[11px] font-medium transition-colors text-center"
        >
          Depois
        </button>
      </div>
    </div>
  )
}
