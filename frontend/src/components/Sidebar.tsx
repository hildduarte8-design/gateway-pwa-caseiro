import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTheme } from '../contexts/ThemeContext'
import { THEME } from '../config/theme'

interface SidebarProps {
  usuarioNome?: string
  usuarioEmail?: string
  usuarioFotoUrl?: string
  isAdmin?: boolean
  usuarioRole?: string
  onLogout: () => void
}

const menuCliente = [
  { nome: 'Início', rota: '/cliente/inicio', icone: '🏠' },
  { nome: 'Minhas Faturas', rota: '/cliente/faturas', icone: '📄' },
  { nome: 'Meu Plano', rota: '/cliente/plano', icone: '📋' },
  { nome: 'Meu Perfil', rota: '/cliente/perfil', icone: '👤' },
  { nome: 'Falar com Agência', rota: '/cliente/suporte', icone: '💬' },
]

export default function Sidebar({
  usuarioNome = 'Usuário',
  usuarioEmail = 'user@email.com',
  usuarioFotoUrl,
  isAdmin = false,
  usuarioRole,
  onLogout,
}: SidebarProps) {
  const [expandido, setExpandido] = useState(false)
  const [drawerAberto, setDrawerAberto] = useState(false)
  const [confirmarSaidaAberto, setConfirmarSaidaAberto] = useState(false)
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const asideRef = useRef<HTMLElement>(null)

  const isAtivo = (rota: string) => location.pathname.startsWith(rota)
  const ehSuperUser = isAdmin || usuarioRole === 'admin' || usuarioRole === 'gestor'

  // Clique fora retrai a sidebar DESKTOP
  useEffect(() => {
    if (!expandido || drawerAberto) return

    const handleClickFora = (e: MouseEvent) => {
      if (asideRef.current && !asideRef.current.contains(e.target as Node)) {
        setExpandido(false)
      }
    }

    document.addEventListener('mousedown', handleClickFora)
    return () => document.removeEventListener('mousedown', handleClickFora)
  }, [expandido, drawerAberto])

  // Trava o scroll do body enquanto o drawer mobile está aberto
  useEffect(() => {
    if (drawerAberto) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawerAberto])

  const AvatarCirculo = ({ tamanho = 'w-9 h-9' }: { tamanho?: string }) =>
    usuarioFotoUrl ? (
      <img src={usuarioFotoUrl} alt={usuarioNome} className={`${tamanho} rounded-full object-cover flex-shrink-0`} />
    ) : (
      <div className={`${tamanho} rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-base flex-shrink-0`}>
        {usuarioNome.charAt(0).toUpperCase()}
      </div>
    )

  const criarConteudo = (estaExpandido: boolean, ehMobile: boolean) => {
    const fecharDrawerSeMobile = () => {
      if (ehMobile) setDrawerAberto(false)
    }

    const Label = ({ children, largura = 'max-w-[160px]' }: { children: React.ReactNode; largura?: string }) => (
      <span
        className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
          estaExpandido ? `${largura} opacity-100 ml-3` : 'max-w-0 opacity-0 ml-0'
        }`}
      >
        {children}
      </span>
    )

    // Componente Tooltip integrado com o estado de expansão
    const MenuItemTooltip = ({ label, children, onClick, className, to }: { label: string; children: React.ReactNode; onClick?: () => void; className: string; to?: string }) => {
      const content = (
        <div
          onClick={onClick}
          className={`relative group flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${className}`}
        >
          {children}
          {/* Tooltip aparece apenas se a sidebar estiver recolhida (Desktop) */}
          {!estaExpandido && !ehMobile && (
            <div className="absolute left-full ml-3 px-2.5 py-1 bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold rounded-md shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 z-50 whitespace-nowrap">
              {label}
            </div>
          )}
        </div>
      )

      if (to) {
        return <Link to={to} onClick={fecharDrawerSeMobile}>{content}</Link>
      }
      return content
    }

    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto overflow-x-hidden pt-2">
          {isAdmin ? (
            <div className="space-y-1 p-2">
              {/* Painel Admin / Início */}
              <MenuItemTooltip
                label="Painel Admin"
                to="/admin"
                className={
                  location.pathname === '/admin' || location.pathname === '/admin/' || location.pathname === '/admin/dashboard'
                    ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 font-semibold'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                }
              >
                <span className="text-xl">👑</span>
                <Label><span className="font-semibold text-sm">Painel Admin</span></Label>
              </MenuItemTooltip>

              {/* Clientes */}
              <MenuItemTooltip
                label="Clientes"
                to="/admin/clientes"
                className={
                  isAtivo('/admin/clientes')
                    ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                }
              >
                <span className="text-xl">👥</span>
                <Label><span className="font-semibold text-sm">Clientes</span></Label>
              </MenuItemTooltip>

              {/* Serviços */}
              <MenuItemTooltip
                label="Serviços"
                to="/admin/servicos"
                className={
                  isAtivo('/admin/servicos')
                    ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                }
              >
                <span className="text-xl">⚙️</span>
                <Label><span className="font-semibold text-sm">Serviços</span></Label>
              </MenuItemTooltip>

              {/* Financeiro / Fiscal */}
              <MenuItemTooltip
                label="Financeiro / Fiscal"
                to="/admin/financeiro"
                className={
                  isAtivo('/admin/financeiro')
                    ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                }
              >
                <span className="text-xl">💰</span>
                <Label><span className="font-semibold text-sm">Financeiro / Fiscal</span></Label>
              </MenuItemTooltip>

              {/* Auditoria */}
              <MenuItemTooltip
                label="Auditoria"
                to="/admin/auditoria"
                className={
                  isAtivo('/admin/auditoria')
                    ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                }
              >
                <span className="text-xl">📋</span>
                <Label><span className="font-semibold text-sm">Auditoria</span></Label>
              </MenuItemTooltip>

              {/* Equipe & Permissões */}
              {ehSuperUser && (
                <MenuItemTooltip
                  label="Equipe & Permissões"
                  to="/admin/usuarios"
                  className={
                    isAtivo('/admin/usuarios')
                      ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 font-semibold'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }
                >
                  <span className="text-xl">🛡️</span>
                  <Label><span className="font-semibold text-sm">Equipe & Permissões</span></Label>
                </MenuItemTooltip>
              )}
            </div>
          ) : (
            <nav className="p-2 space-y-1">
              {menuCliente.map((item) => (
                <MenuItemTooltip
                  key={item.rota}
                  label={item.nome}
                  to={item.rota}
                  className={`mx-2 ${
                    isAtivo(item.rota)
                      ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-lg">{item.icone}</span>
                  <Label largura="max-w-[160px]">
                    <span className="text-sm font-medium">{item.nome}</span>
                  </Label>
                </MenuItemTooltip>
              ))}
            </nav>
          )}
        </div>

        <div className="border-t border-gray-200 dark:border-slate-700 p-2 space-y-1 flex-shrink-0">
          <div className="relative group">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
            >
              <span className="text-lg">{theme === 'dark' ? '☀️' : '🌙'}</span>
              <Label>
                <span>{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span>
              </Label>
            </button>
            {!estaExpandido && !ehMobile && (
              <div className="absolute left-full ml-3 px-2.5 py-1 bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold rounded-md shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 z-50 whitespace-nowrap">
                {theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}
              </div>
            )}
          </div>

          <div className="relative group">
            <button
              type="button"
              onClick={() => setConfirmarSaidaAberto(true)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              <span className="text-xl">🚪</span>
              <Label>
                <span className="font-semibold text-sm">Sair</span>
              </Label>
            </button>
            {!estaExpandido && !ehMobile && (
              <div className="absolute left-full ml-3 px-2.5 py-1 bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold rounded-md shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 z-50 whitespace-nowrap">
                Sair
              </div>
            )}
          </div>
        </div>

        <Link
          to="/cliente/perfil"
          onClick={fecharDrawerSeMobile}
          className="flex items-center gap-3 px-4 py-3 border-t border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all flex-shrink-0"
        >
          <AvatarCirculo tamanho={estaExpandido ? 'w-9 h-9' : 'w-8 h-8'} />
          <div
            className={`overflow-hidden text-left transition-all duration-300 ${
              estaExpandido ? 'max-w-[160px] opacity-100' : 'max-w-0 opacity-0'
            }`}
          >
            <p className="text-sm font-semibold text-gray-900 dark:text-white truncate whitespace-nowrap">{usuarioNome}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate whitespace-nowrap">{usuarioEmail}</p>
          </div>
        </Link>
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setDrawerAberto(!drawerAberto)}
        className="md:hidden fixed top-3 left-3 z-50 p-1.5 rounded-lg text-white hover:opacity-90 transition-opacity"
        style={{ backgroundColor: THEME.colors.primary }}
      >
        <span className="text-xl">{drawerAberto ? '✕' : '☰'}</span>
      </button>

      <div
        onClick={() => setDrawerAberto(false)}
        className={`md:hidden fixed inset-0 bg-black/40 z-30 transition-opacity duration-300 ${
          drawerAberto ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <div
        className={`md:hidden fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 z-40 overflow-y-auto shadow-lg transition-transform duration-300 ease-in-out pt-14 ${
          drawerAberto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {criarConteudo(true, true)}
      </div>

      <aside
        ref={asideRef}
        onClick={(e) => {
          if (!expandido) {
            const target = e.target as HTMLElement
            if (target.closest('button, a')) {
              setExpandido(true)
            }
          }
        }}
        className={`hidden md:flex flex-col h-full transition-all duration-300 border-r border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${
          expandido ? 'w-64' : 'w-20'
        }`}
      >
        {criarConteudo(expandido, false)}
      </aside>

      {confirmarSaidaAberto && (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center px-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl max-w-sm w-full p-6 space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Sair da conta</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Tem certeza que deseja sair? Você precisará fazer login novamente para continuar.
            </p>
            <div className="flex gap-3 justify-end pt-2">
              <button
                type="button"
                onClick={() => setConfirmarSaidaAberto(false)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmarSaidaAberto(false)
                  onLogout()
                }}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-red-600 text-white hover:bg-red-700 transition-all"
              >
                Sair
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
