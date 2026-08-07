import { THEME } from '../config/theme'
import { Usuario } from '../types/cobranca'
import { GatewayStatus } from './GatewayStatus'
import { Tooltip } from './Tooltip' // 🚀 Importando nosso Tooltip padrão

interface HeaderProps {
  usuario?: Usuario
  onLogout?: () => void
  paginaAtual?: string
  onNavegar?: (pagina: string) => void
  token?: string
  BACKEND_URL?: string
}

export default function Header({ token = '', BACKEND_URL = '' }: HeaderProps) {
  return (
    <header
      className="text-white shadow-sm sticky top-0 z-40 w-full"
      style={{ backgroundColor: THEME.colors.primary, transform: 'translateZ(0)' }}
    >
      <div className="w-full px-6 py-3 flex items-center justify-between pl-16 md:pl-6">
        {/* Lado Esquerdo: Marca / Logo */}
        <div className="flex items-center gap-3">
          <span className="text-xl opacity-90">👑</span>
          <div>
            <h1 className="text-lg font-bold leading-tight">{THEME.appName}</h1>
            <p className="text-white/70 text-xs">Sistema de Cobranças</p>
          </div>
        </div>

        {/* Lado Direito: Status e Notificações com nosso padrão de Tooltip */}
        <div className="flex items-center gap-3">
          <GatewayStatus token={token} BACKEND_URL={BACKEND_URL} />

          <Tooltip content="Notificações" side="left">
            <button
              type="button"
              onClick={() => {
                // Ação do sininho
              }}
              className="relative p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center justify-center cursor-pointer shadow-sm"
            >
              <span className="text-lg">🔔</span>
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-sm animate-pulse">
                3
              </span>
            </button>
          </Tooltip>
        </div>
      </div>
    </header>
  )
}
