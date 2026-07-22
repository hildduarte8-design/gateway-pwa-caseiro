import { THEME } from '../config/theme'
import { Usuario } from '../types/cobranca'

interface HeaderProps {
  usuario?: Usuario
  onLogout?: () => void
  paginaAtual?: string
  onNavegar?: (pagina: string) => void
}

// Header agora é só uma barra decorativa (logo + nome do app).
// Toda navegação, avatar e logout já são feitos pela Sidebar.
//
// A cor de fundo vem de THEME.colors.primary (config/theme.ts), que já é
// configurável via VITE_PRIMARY_COLOR — assim o Header respeita o
// esquema white label de cada cliente automaticamente, sem precisar
// mexer em código pra trocar de marca.
export default function Header(_props: HeaderProps) {
  return (
    <header
      className="text-white shadow-sm sticky top-0 z-40"
      style={{ backgroundColor: THEME.colors.primary, transform: 'translateZ(0)' }}
    >
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3 pl-16 md:pl-4">
        <span className="text-xl opacity-90">👑</span>
        <div>
          <h1 className="text-lg font-bold leading-tight">{THEME.appName}</h1>
          <p className="text-white/70 text-xs">Sistema de Cobranças</p>
        </div>
      </div>
    </header>
  )
}
