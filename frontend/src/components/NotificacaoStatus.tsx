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
  onDisparar,
  onInstalar,
}: NotificacaoStatusProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Notificações Push */}
      <div
        className={`rounded-lg p-6 border-2 transition ${
          ativa ? 'bg-green-50 border-green-300' : 'bg-yellow-50 border-yellow-300'
        }`}
      >
        <div className="flex items-center gap-3 mb-4">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center ${
              ativa ? 'bg-green-200' : 'bg-yellow-200'
            }`}
          >
            {ativa ? '✅' : '🔔'}
          </div>
          <div>
            <h3 className={`font-bold text-lg ${ativa ? 'text-green-800' : 'text-yellow-800'}`}>
              {ativa ? 'Notificações Ativas' : 'Ativar Notificações'}
            </h3>
            <p className={`text-sm ${ativa ? 'text-green-700' : 'text-yellow-700'}`}>
              {ativa ? 'Você receberá alertas de cobrança' : 'Clique para receber alertas em tempo real'}
            </p>
          </div>
        </div>
        {!ativa && (
          <button
            onClick={onAtivar}
            className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition"
          >
            🔔 Ativar Notificações
          </button>
        )}
        {ativa && (
          <div className="space-y-2">
            <p className="text-sm text-green-700">✓ Push notifications ativadas</p>
            <p className="text-sm text-green-700">✓ Token de dispositivo registrado</p>
            <button
              onClick={onDisparar}
              className="w-full bg-gradient-to-r from-green-500 to-emerald-500 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition mt-3"
            >
              🚨 Disparar Teste
            </button>
          </div>
        )}
      </div>

      {/* Instalação do App */}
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

      {/* App já instalado */}
      {appInstalado && (
        <div className="bg-green-50 rounded-lg p-6 border-2 border-green-300">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full flex items-center justify-center bg-green-200">
              ✅
            </div>
            <div>
              <h3 className="font-bold text-lg text-green-800">App Instalado</h3>
              <p className="text-sm text-green-700">Você já está usando o app instalado</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
