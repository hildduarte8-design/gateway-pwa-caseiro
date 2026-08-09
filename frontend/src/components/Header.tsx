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
    <header className="sticky top-0 z-40 w-full bg-white/90 dark:bg-[#0b0f19]/90 backdrop-blur-lg border-b border-gray-200 dark:border-slate-800 transition-colors">
      {/* 
        Ajustei o padding horizontal (px-4) e removi o pl-16 fixo que empurrava o conteúdo.
        Agora usamos flexbox com justify-between para distribuir o espaço naturalmente.
      */}
      <div className="flex items-center justify-between w-full h-16 px-4 md:px-8 max-w-7xl mx-auto">
        
        {/* Lado Esquerdo: Marca */}
        <div className="flex items-center gap-3">
          {/* Logo compacta */}
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-sm shadow-sm">
            👑
          </div>
          <div className="hidden sm:block">
            <h1 className="text-sm font-extrabold text-gray-900 dark:text-white leading-tight">
              {THEME.appName}
            </h1>
            <p className="text-gray-400 dark:text-gray-500 text-[10px] font-bold tracking-wider uppercase">
              Sistema de Cobranças
            </p>
          </div>
        </div>

        {/* Lado Direito: Status e Notificações (Com background sólido agora) */}
        <div className="flex items-center gap-2 md:gap-3">
          
          {/* Container com fundo sólido para garantir contraste */}
          <div className="bg-gray-100 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 px-3 py-2 shadow-sm">
            <GatewayStatus token={token} BACKEND_URL={BACKEND_URL} />
          </div>

          <Tooltip content="Notificações" side="left">
            <button
              type="button"
              onClick={() => {}}
              className="relative p-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 transition-all flex items-center justify-center cursor-pointer shadow-sm border border-gray-200 dark:border-slate-700"
            >
              <span className="text-base">🔔</span>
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
