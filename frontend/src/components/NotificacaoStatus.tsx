interface NotificacaoStatusProps {
  ativa: boolean
  appInstalado: boolean
  onAtivar: () => void
  onInstalar: () => void
  onDisparar?: () => void
}

export default function NotificacaoStatus({
  ativa,
  appInstalado,
  onAtivar,
  onInstalar,
}: NotificacaoStatusProps) {
  // Se as notificações já estão ativas e o PWA instalado, não exibe nada
  if (ativa && appInstalado) {
    return null
  }

  const mostrarAmbos = !ativa && !appInstalado

  return (
    <div className={`grid grid-cols-1 ${mostrarAmbos ? 'md:grid-cols-2' : ''} gap-4 md:gap-6 my-4`}>
      {/* 🔔 Card: Ativar Notificações Push */}
      {!ativa && (
        <div className="rounded-2xl p-5 md:p-6 border bg-amber-50/80 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50 transition-all flex flex-col justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-amber-100 dark:bg-amber-900/50 text-xl shrink-0">
              🔔
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-extrabold text-base md:text-lg text-amber-900 dark:text-amber-200 leading-snug">
                Ativar Notificações
              </h3>
              <p className="text-xs md:text-sm text-amber-700 dark:text-amber-400 mt-0.5">
                Receba alertas e atualizações importantes do sistema em tempo real.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onAtivar}
            className="w-full bg-amber-500 hover:bg-amber-600 active:scale-[0.99] text-white font-bold py-2.5 px-4 rounded-xl shadow-sm shadow-amber-500/20 transition-all cursor-pointer flex items-center justify-center gap-2 text-sm"
          >
            🔔 Ativar Notificações
          </button>
        </div>
      )}

      {/* 📱 Card: Instalar PWA */}
      {!appInstalado && (
        <div className="rounded-2xl p-5 md:p-6 border bg-blue-50/80 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800/50 transition-all flex flex-col justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-11 h-11 rounded-xl flex items-center justify-center bg-blue-100 dark:bg-blue-900/50 text-xl shrink-0">
              📱
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="font-extrabold text-base md:text-lg text-blue-900 dark:text-blue-200 leading-snug">
                Instalar App
              </h3>
              <p className="text-xs md:text-sm text-blue-700 dark:text-blue-400 mt-0.5">
                Adicione o sistema à sua tela inicial para um acesso mais rápido como aplicativo.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onInstalar}
            className="w-full bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold py-2.5 px-4 rounded-xl shadow-sm shadow-blue-600/20 transition-all cursor-pointer flex items-center justify-center gap-2 text-sm"
          >
            📥 Instalar Aplicativo
          </button>
        </div>
      )}
    </div>
  )
}
