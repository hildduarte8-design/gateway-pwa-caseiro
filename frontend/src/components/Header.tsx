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
        1. Removido 'max-w-7xl mx-auto' -> Agora ocupa 100% da tela e gruda nas bordas!
        2. pl-12 no mobile protege o espaço do botão hamburguer. px-6 garante margem no desktop.
      */}
      <div className="flex items-center justify-between w-full h-16 pl-12 pr-2 md:px-6 gap-2">
        
        {/* Lado Esquerdo: Marca */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="flex flex-col min-w-0">
            {/* 'truncate' evita que o texto quebre ou empurre a tela gerando scroll horizontal */}
            <h1 className="text-base md:text-lg font-extrabold text-gray-900 dark:text-white leading-tight truncate">
              👑 {THEME.appName}
            </h1>
            <p className="text-gray-400 dark:text-gray-500 text-[9px] md:text-[10px] font-bold tracking-wider uppercase hidden sm:block truncate">
              Sistema de Cobranças
            </p>
          </div>
        </div>

        {/* Lado Direito: Status e Notificações */}
        {/* 'shrink-0' impede esmagamento. O text-gray-900 força os itens herdarem cor escura no modo claro! */}
        <div className="flex items-center gap-1 md:gap-3 shrink-0 text-gray-900 dark:text-white">
          
          {/* REMOVIDO o card em volta do status! Apenas renderiza o componente limpo. */}
          <GatewayStatus token={token} BACKEND_URL={BACKEND_URL} />

          <Tooltip content="Notificações" side="left">
            <button
              type="button"
              onClick={() => {}}
              // Botão do sino transparente por padrão, ganha fundo sutil apenas ao passar o mouse
              className="relative p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-slate-800 text-gray-700 dark:text-gray-200 transition-all flex items-center justify-center cursor-pointer"
            >
              <span className="text-xl">🔔</span>
              <span className="absolute top-0 right-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow-sm animate-pulse">
                3
              </span>
            </button>
          </Tooltip>
          
        </div>

      </div>
    </header>
  )
}
