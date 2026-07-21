import { useState, useRef, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTheme } from '../contexts/ThemeContext'

interface SidebarProps {
  usuarioNome?: string
  usuarioEmail?: string
  usuarioFotoUrl?: string
  isAdmin?: boolean
  onLogout: () => void
}

export default function Sidebar({ usuarioNome = 'Usuário', usuarioEmail = 'user@email.com', usuarioFotoUrl, isAdmin = false, onLogout }: SidebarProps) {
  const [expandido, setExpandido] = useState(isAdmin)
  const [menuClienteAberto, setMenuClienteAberto] = useState(false)
  const [drawerAberto, setDrawerAberto] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const asideRef = useRef<HTMLElement>(null)

  const isAtivo = (rota: string) => location.pathname.startsWith(rota)

  useEffect(() => {
    if (!isAdmin || !expandido) return

    const handleClickFora = (e: MouseEvent) => {
      if (asideRef.current && !asideRef.current.contains(e.target as Node)) {
        setExpandido(false)
        setMenuClienteAberto(false)
      }
    }

    document.addEventListener('mousedown', handleClickFora)
    return () => document.removeEventListener('mousedown', handleClickFora)
  }, [isAdmin, expandido])

  const handleClickPainelAdmin = (e: React.MouseEvent) => {
    if (!expandido) {
      e.preventDefault()
      setExpandido(true)
      return
    }
    navigate('/admin')
  }

  const menuCliente = [
    { nome: 'Início', rota: '/cliente/inicio', icone: '🏠' },
    { nome: 'Minhas Faturas', rota: '/cliente/faturas', icone: '📄' },
    { nome: 'Meu Plano', rota: '/cliente/plano', icone: '📋' },
    { nome: 'Meu Perfil', rota: '/cliente/perfil', icone: '👤' },
    { nome: 'Falar com Agência', rota: '/cliente/suporte', icone: '💬' },
  ]

  const AvatarCirculo = ({ tamanho = 'w-10 h-10' }: { tamanho?: string }) => (
    usuarioFotoUrl ? (
      <img
        src={usuarioFotoUrl}
        alt={usuarioNome}
        className={`${tamanho} rounded-full object-cover mx-auto`}
      />
    ) : (
      <div className={`${tamanho} rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-lg mx-auto`}>
        {usuarioNome.charAt(0).toUpperCase()}
      </div>
    )
  )

  // ============ VERSÃO: CLIENTE COMUM ============
  if (!isAdmin) {
    const conteudoClienteSimples = (
      <div className="flex flex-col h-full">
        <div className="p-4 border-b border-gray-200 dark:border-slate-700 space-y-2 flex-shrink-0">
          <AvatarCirculo />
          <p className="text-sm font-semibold text-gray-900 dark:text-white text-center">{usuarioNome}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center truncate">{usuarioEmail}</p>
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-2">
          {menuCliente.map((item) => (
            <Link
              key={item.rota}
              to={item.rota}
              onClick={() => setDrawerAberto(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                isAtivo(item.rota)
                  ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              <span className="text-lg">{item.icone}</span>
              <span>{item.nome}</span>
            </Link>
          ))}
        </nav>

        <div className="border-t border-gray-200 dark:border-slate-700 p-4 space-y-2 flex-shrink-0">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
          >
            <span className="text-lg">{theme === 'dark' ? '☀️' : '🌙'}</span>
            <span>{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span>
          </button>

          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 font-medium transition-all"
          >
            <span className="text-lg">🚪</span>
            <span>Sair</span>
          </button>
        </div>
      </div>
    )

    return (
      <>
        <button
          onClick={() => setDrawerAberto(!drawerAberto)}
          className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
        >
          <span className="text-2xl">{drawerAberto ? '✕' : '☰'}</span>
        </button>

        {drawerAberto && (
          <>
            <div
              className="md:hidden fixed inset-0 bg-black/40 z-30"
              onClick={() => setDrawerAberto(false)}
            />
            <div className="md:hidden fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 z-40 overflow-y-auto shadow-lg">
              {conteudoClienteSimples}
            </div>
          </>
        )}

        <aside className="hidden md:flex flex-col h-full w-64 border-r border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {conteudoClienteSimples}
        </aside>
      </>
    )
  }

  // ============ VERSÃO: ADMIN ============
  const conteudoAdmin = (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-gray-200 dark:border-slate-700 space-y-2 flex-shrink-0">
        <AvatarCirculo tamanho={expandido ? 'w-10 h-10' : 'w-8 h-8'} />
        {expandido && (
          <>
            <p className="text-sm font-semibold text-gray-900 dark:text-white text-center">{usuarioNome}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center truncate">{usuarioEmail}</p>
          </>
        )}
      </div>

      <div className="flex-1 overflow-y-auto overflow-x-hidden">
        <Link
          to="/admin"
          onClick={handleClickPainelAdmin}
          className={`flex items-center gap-3 px-4 py-3 mx-2 mt-2 rounded-lg transition-all ${
            isAtivo('/admin')
              ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 border-l-4 border-orange-600'
              : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
          }`}
        >
          <span className="text-xl">👑</span>
          {expandido && <span className="font-semibold text-sm">Painel Admin</span>}
        </Link>

        <div className="mt-2">
          <button
            onClick={() => {
              if (!expandido) {
                setExpandido(true)
                return
              }
              setMenuClienteAberto(!menuClienteAberto)
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 mx-2 rounded-lg transition-all ${
              menuCliente.some(item => isAtivo(item.rota))
                ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
            }`}
          >
            <span className="text-xl">📊</span>
            {expandido && (
              <>
                <span className="font-semibold text-sm flex-1 text-left">Cliente</span>
                <span className={`text-sm transition-transform ${menuClienteAberto ? 'rotate-180' : ''}`}>
                  ▼
                </span>
              </>
            )}
          </button>

          {menuClienteAberto && expandido && (
            <div className="ml-4 mt-1 space-y-1">
              {menuCliente.map((item) => (
                <Link
                  key={item.rota}
                  to={item.rota}
                  className={`flex items-center gap-3 px-4 py-2 rounded-lg text-sm transition-all ${
                    isAtivo(item.rota)
                      ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <span>{item.icone}</span>
                  <span>{item.nome}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-gray-200 dark:border-slate-700 p-2 space-y-1 flex-shrink-0">
        <button
          onClick={toggleTheme}
          className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all ${
            expandido ? 'justify-start' : 'justify-center'
          }`}
        >
          <span className="text-lg">{theme === 'dark' ? '☀️' : '🌙'}</span>
          {expandido && <span>{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span>}
        </button>

        <button
          onClick={onLogout}
          className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 ${
            expandido ? 'justify-start' : 'justify-center'
          }`}
        >
          <span className="text-xl">🚪</span>
          {expandido && <span className="font-semibold text-sm">Sair</span>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      <button
        onClick={() => setDrawerAberto(!drawerAberto)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
      >
        <span className="text-2xl">{drawerAberto ? '✕' : '☰'}</span>
      </button>

      {drawerAberto && (
        <>
          <div
            className="md:hidden fixed inset-0 bg-black/40 z-30"
            onClick={() => setDrawerAberto(false)}
          />
          <div className="md:hidden fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 z-40 overflow-y-auto shadow-lg">
            {conteudoAdmin}
          </div>
        </>
      )}

      <aside
        ref={asideRef}
        className={`hidden md:flex flex-col h-full transition-all duration-300 border-r border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${
          expandido ? 'w-64' : 'w-20'
        }`}
      >
        {conteudoAdmin}
      </aside>
    </>
  )
}
