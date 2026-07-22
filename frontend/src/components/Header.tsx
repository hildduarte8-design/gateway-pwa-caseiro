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
export default function Header(_props: HeaderProps) {
  return (
    <header className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 py-4 flex items-center gap-3 pl-16 md:pl-4">
        <span className="text-2xl">👑</span>
        <div>
          <h1 className="text-xl font-bold leading-tight">{THEME.appName}</h1>
          <p className="text-indigo-100 text-xs">Sistema de Cobranças</p>
        </div>
      </div>
    </header>
  )
}
