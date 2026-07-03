interface NotificacaoStatusProps {
  ativa: boolean
  appInstalado: boolean
  onAtivar: () => void
  onDisparar: () => void
  onInstalar: () => void
}

export default function NotificacaoStatus({
  ativa,
  appInstalado,
  onAtivar,
  onInstalar,
}: NotificacaoStatusProps) {
  // Se já está tudo certo (notificações ativas + app instalado), não há nada a mostrar
  if (ativa && appInstalado) {
    return null
  }

  const mostrarAmbos = !ativa && !appInstalado

  return (
    <div className={`grid grid-cols-1 ${mostrarAmbos ? 'md:grid-cols-2' : ''} gap-6`}>
      {/* Notificações Push — só aparece se ainda não estiver ativa */}
      {!ativa && (
        <div className="rounded-lg p-6 border-2 bg-yellow-50 border-yellow-300 transition">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-yellow-200">
              🔔
            </div>
            <div>
              <h3 className="font-bold text-lg text-yellow-800">Ativar Notificações</h3>
              <p className="text-sm text-yellow-700">Clique para receber alertas em tempo real</p>
            </div>
          </div>
          <button
            onClick={onAtivar}
            className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition"
          >
            🔔 Ativar Notificações
          </button>
        </div>
      )}

      {/* Instalação do App — só aparece se ainda não estiver instalado */}
      {!appInstalado && (
        <div className="bg-blue-50 rounded-lg p-6 border-2 border-blue-300">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-blue-200">
              📱
            </div>
            <div>
              <h3 className="font-bold text-lg text-blue-800">Instalar App</h3>
              <p className="text-sm text-blue-700">Adicione à tela inicial</p>
            </div>
          </div>
          <p className="text-sm text-blue-700 mb-3">
            Um ícone aparecerá quando você abrir em um navegador mobile-friendly
          </p>
          <button
            onClick={onInstalar}
            className="w-full bg-gradient-to-r from-blue-500 to-cyan-500 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition"
          >
            📥 Instalar App
          </button>
        </div>
      )}
    </div>
  )
}
