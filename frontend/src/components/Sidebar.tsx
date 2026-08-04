import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTheme } from '../contexts/ThemeContext'
import { THEME } from '../config/theme'

interface SidebarProps {
  usuarioNome?: string
  usuarioEmail?: string
  usuarioFotoUrl?: string
  isAdmin?: boolean
  onLogout: () => void
}

const menuClientesAdmin = [
  { nome: 'Clientes Ativos', rota: '/admin/clientes', icone: '👥' },
  { nome: 'Desativados', rota: '/admin/desativados', icone: '🚫' },
];

const menuCliente = [
  { nome: 'Início', rota: '/cliente/inicio', icone: '🏠' },
  { nome: 'Minhas Faturas', rota: '/cliente/faturas', icone: '📄' },
  { nome: 'Meu Plano', rota: '/cliente/plano', icone: '📋' },
  { nome: 'Meu Perfil', rota: '/cliente/perfil', icone: '👤' },
  { nome: 'Falar com Agência', rota: '/cliente/suporte', icone: '💬' },
]

export default function Sidebar({ usuarioNome = 'Usuário', usuarioEmail = 'user@email.com', usuarioFotoUrl, isAdmin = false, onLogout }: SidebarProps) {
  const [expandido, setExpandido] = useState(false)
  const [menuClienteAberto, setMenuClienteAberto] = useState(false)

  const [menuClientesAdminAberto, setMenuClientesAdminAberto] = useState(false)
  
  const [drawerAberto, setDrawerAberto] = useState(false)
  const [confirmarSaidaAberto, setConfirmarSaidaAberto] = useState(false)
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const asideRef = useRef<HTMLElement>(null)

  const isAtivo = (rota: string) => location.pathname.startsWith(rota)

  // Clique fora retrai a sidebar DESKTOP. Só roda quando o drawer mobile
  // NÃO está aberto, pra nunca interferir com toques no menu do celular.
  useEffect(() => {
    if (!expandido || drawerAberto) return

    const handleClickFora = (e: MouseEvent) => {
      if (asideRef.current && !asideRef.current.contains(e.target as Node)) {
        setExpandido(false)
        setMenuClienteAberto(false)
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
    return () => { document.body.style.overflow = '' }
  }, [drawerAberto])

  const AvatarCirculo = ({ tamanho = 'w-9 h-9' }: { tamanho?: string }) => (
    usuarioFotoUrl ? (
      <img src={usuarioFotoUrl} alt={usuarioNome} className={`${tamanho} rounded-full object-cover flex-shrink-0`} />
    ) : (
      <div className={`${tamanho} rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-base flex-shrink-0`}>
        {usuarioNome.charAt(0).toUpperCase()}
      </div>
    )
  )

  // Gera o conteúdo da sidebar.
  // No MOBILE (ehMobile=true), estaExpandido é sempre true — o menu do
  // celular é tudo-ou-nada (aberto/fechado), nunca "estreito".
  // No DESKTOP, estaExpandido segue o estado real de `expandido`.
  const criarConteudo = (estaExpandido: boolean, ehMobile: boolean) => {
    const fecharDrawerSeMobile = () => { if (ehMobile) setDrawerAberto(false) }

   const handleClickPainelAdmin = () => {
      if (!ehMobile && !estaExpandido) {
        setExpandido(true)
      }
      fecharDrawerSeMobile()
    }

    const handleClickItemCliente = () => {
      if (!ehMobile && !estaExpandido) {
        setExpandido(true)
      }
      fecharDrawerSeMobile()
    }

    const handleClickMenuCliente = () => {
      if (!ehMobile && !estaExpandido) {
        setExpandido(true)
        // Espera a sidebar terminar de expandir (mesma duração da transição
        // de largura, 300ms) antes de mostrar o submenu — evita os itens
        // aparecerem "no meio" da animação de largura e se reajustarem depois.
        setTimeout(() => setMenuClienteAberto(true), 300)
        return
      }
      setMenuClienteAberto(!menuClienteAberto)
    }

    const Label = ({ children, largura = 'max-w-[160px]' }: { children: React.ReactNode, largura?: string }) => (
      <span className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
        estaExpandido ? `${largura} opacity-100 ml-3` : 'max-w-0 opacity-0 ml-0'
      }`}>
        {children}
      </span>
    )

    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto overflow-x-hidden">
          {isAdmin && (
            <>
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
                <Label><span className="font-semibold text-sm">Painel Admin</span></Label>
              </Link>

              <div className="mt-2">
                <button
                  type="button"
                  onClick={handleClickMenuCliente}
                  className={`w-full flex items-center gap-3 px-4 py-3 mx-2 rounded-lg transition-all ${
                    menuCliente.some(item => isAtivo(item.rota))
                      ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xl">📊</span>
                  <Label largura="max-w-[110px]"><span className="font-semibold text-sm">Cliente</span></Label>
                  {estaExpandido && (
                    <span className={`text-sm transition-transform ml-auto ${menuClienteAberto ? 'rotate-180' : ''}`}>▼</span>
                  )}
                </button>

                <div
                  className={`ml-4 mt-1 space-y-1 overflow-hidden transition-all duration-200 ${
                    menuClienteAberto && estaExpandido ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  {menuCliente.map((item) => (
                    <Link
                      key={item.rota}
                      to={item.rota}
                      onClick={fecharDrawerSeMobile}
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
              </div>
            </>
          )}

          {isAdmin && (
  <div className="space-y-1 p-2">
    <p className={`px-4 text-xs font-bold text-gray-400 uppercase tracking-wider mb-2 ${!estaExpandido && 'hidden'}`}>
      Gestão
    </p>

    {/* Visão Geral / Dashboard Admin */}
    <Link
      to="/admin/dashboard"
      onClick={fecharDrawerSeMobile}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
        isAtivo('/admin/dashboard')
          ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
      }`}
    >
      <span className="text-xl">📊</span>
      <Label><span>Visão Geral</span></Label>
    </Link>

    {/* Menu Clientes com Submenu (Ativos / Desativados) */}
    <div>
      <button
        type="button"
        onClick={() => {
          if (!estaExpandido) { setExpandido(true); return; }
          setMenuClientesAdminAberto(!menuClientesAdminAberto)
        }}
        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
          menuClientesAdmin.some(item => isAtivo(item.rota))
            ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
        }`}
      >
        <span className="text-xl">👥</span>
        <Label largura="max-w-[110px]"><span className="font-semibold text-sm">Clientes</span></Label>
        {estaExpandido && (
          <span className={`text-sm transition-transform ml-auto ${menuClientesAdminAberto ? 'rotate-180' : ''}`}>▼</span>
        )}
      </button>

      <div className={`ml-4 mt-1 space-y-1 overflow-hidden transition-all duration-200 ${
        menuClientesAdminAberto && estaExpandido ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
      }`}>
        {menuClientesAdmin.map((item) => (
          <Link
            key={item.rota}
            to={item.rota}
            onClick={fecharDrawerSeMobile}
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
    </div>

    {/* Serviços */}
    <Link
      to="/admin/servicos"
      onClick={fecharDrawerSeMobile}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
        isAtivo('/admin/servicos')
          ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
      }`}
    >
      <span className="text-xl">⚙️</span>
      <Label><span>Serviços</span></Label>
    </Link>

    {/* Financeiro / Fiscal (Espaço reservado para as suas próximas features) */}
    <Link
      to="/admin/financeiro"
      onClick={fecharDrawerSeMobile}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
        isAtivo('/admin/financeiro')
          ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
      }`}
    >
      <span className="text-xl">💰</span>
      <Label><span>Financeiro / Fiscal</span></Label>
    </Link>

    {/* Auditoria */}
    <Link
      to="/admin/auditoria"
      onClick={fecharDrawerSeMobile}
      className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
        isAtivo('/admin/auditoria')
          ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
      }`}
    >
      <span className="text-xl">📋</span>
      <Label><span>Auditoria</span></Label>
    </Link>
  </div>
)}

        <div className="border-t border-gray-200 dark:border-slate-700 p-2 space-y-1 flex-shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
          >
            <span className="text-lg">{theme === 'dark' ? '☀️' : '🌙'}</span>
            <Label><span>{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span></Label>
          </button>

          <button
            type="button"
            onClick={() => setConfirmarSaidaAberto(true)}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
          >
            <span className="text-xl">🚪</span>
            <Label><span className="font-semibold text-sm">Sair</span></Label>
          </button>
        </div>

        <Link
          to="/cliente/perfil"
          onClick={fecharDrawerSeMobile}
          className="flex items-center gap-3 px-4 py-3 border-t border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all flex-shrink-0"
        >
          <AvatarCirculo tamanho={estaExpandido ? 'w-9 h-9' : 'w-8 h-8'} />
          <div className={`overflow-hidden text-left transition-all duration-300 ${
            estaExpandido ? 'max-w-[160px] opacity-100' : 'max-w-0 opacity-0'
          }`}>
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

      {/* Overlay escuro — SEMPRE montado, só alterna opacidade (permite transição suave) */}
      <div
        onClick={() => setDrawerAberto(false)}
        className={`md:hidden fixed inset-0 bg-black/40 z-30 transition-opacity duration-300 ${
          drawerAberto ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* Drawer — SEMPRE montado, só alterna translate-x (permite transição suave) */}
      {/* pt-16 empurra o conteúdo pra começar abaixo do botão hambúrguer/X (top-4 + tamanho do botão) */}
      <div
        className={`md:hidden fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 z-40 overflow-y-auto shadow-lg transition-transform duration-300 ease-in-out pt-14 ${
          drawerAberto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {criarConteudo(true, true)}
      </div>

      <aside
        ref={asideRef}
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
