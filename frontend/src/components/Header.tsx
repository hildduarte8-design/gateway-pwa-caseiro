import { THEME } from '../config/theme'
import { Usuario } from '../types/cobranca'
import { GatewayStatus } from './GatewayStatus'
import { Tooltip } from './Tooltip'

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
    <header className="sticky top-0 z-40 w-full bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border-b border-gray-200/80 dark:border-slate-800/80 transition-colors">
      <div className="w-full px-4 md:px-8 py-3.5 flex items-center justify-between pl-16 md:pl-8 max-w-7xl mx-auto">
        
        {/* Lado Esquerdo: Marca / Logo unificada e limpa */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-100 dark:border-indigo-900/50 flex items-center justify-center text-lg shadow-xs">
            👑
          </div>
          <div>
            <h1 className="text-sm md:text-base font-extrabold text-gray-900 dark:text-white leading-tight">
              {THEME.appName}
            </h1>
            <p className="text-gray-400 dark:text-gray-500 text-[11px] font-medium tracking-wide uppercase">
              Sistema de Cobranças
            </p>
          </div>
        </div>

        {/* Lado Direito: Status e Notificações integrados */}
        <div className="flex items-center gap-3">
          <GatewayStatus token={token} BACKEND_URL={BACKEND_URL} />

          <Tooltip content="Notificações" side="left">
            <button
              type="button"
              onClick={() => {
                // Ação do sininho
              }}
              className="relative p-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 transition-all flex items-center justify-center cursor-pointer shadow-xs border border-gray-200/60 dark:border-slate-700/50"
            >
              <span className="text-base">🔔</span>
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-xs animate-pulse">
                3
              </span>
            </button>
          </Tooltip>
        </div>

      </div>
    </header>
  )
}
