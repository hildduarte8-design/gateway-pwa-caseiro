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
        Ajuste de Padding:
        pl-14 no mobile cria um espaço em branco no canto esquerdo EXATAMENTE do tamanho
        do botão azul de Hamburguer que vem do Sidebar, impedindo que os dois se atropelem. 
      */}
      <div className="flex items-center justify-between w-full h-16 pl-14 pr-3 md:px-8 max-w-7xl mx-auto">
        
        {/* Lado Esquerdo: Marca (Agora visível no celular e sem caixotes redundantes) */}
        <div className="flex items-center gap-2">
          <div className="flex flex-col">
            {/* O 'truncate' impede que o texto quebre para a linha de baixo em celulares pequenos */}
            <h1 className="text-base md:text-lg font-extrabold text-gray-900 dark:text-white leading-tight truncate max-w-[135px] sm:max-w-none">
              👑 {THEME.appName}
            </h1>
            <p className="text-gray-400 dark:text-gray-500 text-[9px] md:text-[10px] font-bold tracking-wider uppercase hidden sm:block">
              Sistema de Cobranças
            </p>
          </div>
        </div>

        {/* Lado Direito: Status e Notificações (Com 'shrink-0' para os botões nunca serem espremidos) */}
        <div className="flex items-center gap-2 md:gap-3 shrink-0">
          
          <div className="bg-gray-100 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 px-2 py-1.5 md:px-3 md:py-2 shadow-sm">
            <GatewayStatus token={token} BACKEND_URL={BACKEND_URL} />
          </div>

          <Tooltip content="Notificações" side="left">
            <button
              type="button"
              onClick={() => {}}
              className="relative p-2 md:p-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-200 transition-all flex items-center justify-center cursor-pointer shadow-sm border border-gray-200 dark:border-slate-700"
            >
              <span className="text-base md:text-lg">🔔</span>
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
