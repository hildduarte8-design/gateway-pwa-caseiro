import { useState, useRef, useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useTheme } from '../contexts/ThemeContext'
import { THEME } from '../config/theme'
import { Tooltip } from './Tooltip'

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

  useEffect(() => {
    if (drawerAberto) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [drawerAberto])

  const AvatarCirculo = ({ tamanho = 'w-9 h-9' }: { tamanho?: string }) =>
    usuarioFotoUrl ? (
      <img src={usuarioFotoUrl} alt={usuarioNome} className={`${tamanho} rounded-full object-cover flex-shrink-0`} />
    ) : (
      <div className={`${tamanho} rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-base flex-shrink-0`}>
        {usuarioNome.charAt(0).toUpperCase()}
      </div>
    )

  // ============================================================
  // ✅ FIX 1: Ícone padronizado — mesma "caixa" (w-8 h-8, centralizado)
  // e mesmo tamanho de fonte (text-xl) pra TODOS os ícones
  // (navegação, tema, sair) ficarem alinhados verticalmente.
  // Antes: nav usava "text-xl w-8 text-center", tema/sair usavam
  // "text-lg w-8 text-center" — a fonte menor deslocava a caixa.
  // ============================================================
  const IconeBox = ({ children }: { children: React.ReactNode }) => (
    <span className="w-8 h-8 flex items-center justify-center text-xl flex-shrink-0">
      {children}
    </span>
  )

  // ============================================================
  // ✅ FIX 3 (o "grid" da print): o Tooltip provavelmente envolve
  // seu filho num wrapper "inline-block" (comum pra posicionar o
  // balão). Um inline-block se ajusta ao TAMANHO DO CONTEÚDO — não
  // ao pai. Como o Link por dentro usa "w-full", ele fica sem uma
  // largura de referência estável enquanto o <aside> anima de
  // w-64 pra w-20, e por 1 frame os itens encolhem pro tamanho do
  // ícone e "quebram linha" lado a lado (o grid da print).
  // Este wrapper força CADA item a ocupar sempre a linha inteira,
  // não importa o que o Tooltip faça internamente.
  // ============================================================
  // ============================================================
  // ✅ FIX 4 (a print mais recente): o destaque do item selecionado
  // ficava mais estreito que a borda do sidebar. Isso acontecia
  // porque o fundo colorido vinha do <Link>, cujo "w-full" dependia
  // do wrapper interno do <Tooltip> — que nem sempre estica 100%.
  // Agora o fundo do item ativo é pintado aqui, no ItemFull, que é
  // sempre "block w-full" garantido (elemento de bloco sempre
  // ocupa a largura total do pai, sem depender de nada por dentro).
  // ============================================================
  const ItemFull = ({
    children,
    ativo = false,
    corAtiva = 'bg-indigo-100 dark:bg-indigo-900/40',
  }: {
    children: React.ReactNode
    ativo?: boolean
    corAtiva?: string
  }) => (
    <div className={`block w-full rounded-lg transition-all ${ativo ? corAtiva : ''}`}>
      {children}
    </div>
  )

  const criarConteudo = (estaExpandido: boolean, ehMobile: boolean) => {
    const fecharDrawerSeMobile = () => {
      if (ehMobile) setDrawerAberto(false)
    }

    // ============================================================
    // ✅ FIX 2: Label agora usa CSS Grid com transição de
    // grid-template-columns (1fr → 0fr) em vez de width fixa em px.
    // Isso elimina o "pulo de grade" ao retrair: o grid encolhe a
    // coluna suavemente e o conteúdo nunca reflui/quebra linha no
    // meio da animação, porque a largura interna acompanha o grid
    // ao invés de ficar presa a um valor fixo (w-[160px]) que
    // colidia com o texto antes do fade terminar.
    // ============================================================
    const Label = ({ children }: { children: React.ReactNode }) => (
      <div
        className={`grid overflow-hidden transition-all duration-300 ease-in-out ${
          estaExpandido ? 'grid-cols-[1fr] opacity-100 ml-3' : 'grid-cols-[0fr] opacity-0 ml-0'
        }`}
      >
        <div className="overflow-hidden whitespace-nowrap min-w-0">{children}</div>
      </div>
    )

    return (
      <div className="flex flex-col h-full overflow-hidden">
        <div className="flex-1 overflow-y-auto overflow-x-hidden pt-2">
          {isAdmin ? (
            <div className="flex flex-col space-y-1 p-2">
              {/* Painel Admin / Início */}
              <ItemFull
                ativo={location.pathname === '/admin' || location.pathname === '/admin/' || location.pathname === '/admin/dashboard'}
                corAtiva="bg-orange-100 dark:bg-orange-900/40"
              >
                <Tooltip content="Painel Admin" disabled={estaExpandido || ehMobile}>
                  <Link
                    to="/admin"
                    onClick={fecharDrawerSeMobile}
                    className={`w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg transition-all ${
                      location.pathname === '/admin' || location.pathname === '/admin/' || location.pathname === '/admin/dashboard'
                        ? 'bg-orange-100 dark:bg-orange-900/40 text-orange-700 dark:text-orange-300 font-semibold'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <IconeBox>👑</IconeBox>
                    <Label><span className="font-semibold text-sm">Painel Admin</span></Label>
                  </Link>
                </Tooltip>
              </ItemFull>

              {/* Clientes */}
              <ItemFull ativo={isAtivo('/admin/clientes')}>
                <Tooltip content="Clientes" disabled={estaExpandido || ehMobile}>
                  <Link
                    to="/admin/clientes"
                    onClick={fecharDrawerSeMobile}
                    className={`w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg transition-all ${
                      isAtivo('/admin/clientes')
                        ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <IconeBox>👥</IconeBox>
                    <Label><span className="font-semibold text-sm">Clientes</span></Label>
                  </Link>
                </Tooltip>
              </ItemFull>

              {/* Serviços */}
              <ItemFull ativo={isAtivo('/admin/servicos')}>
                <Tooltip content="Serviços" disabled={estaExpandido || ehMobile}>
                  <Link
                    to="/admin/servicos"
                    onClick={fecharDrawerSeMobile}
                    className={`w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg transition-all ${
                      isAtivo('/admin/servicos')
                        ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <IconeBox>⚙️</IconeBox>
                    <Label><span className="font-semibold text-sm">Serviços</span></Label>
                  </Link>
                </Tooltip>
              </ItemFull>

              {/* Financeiro / Fiscal */}
              <ItemFull ativo={isAtivo('/admin/financeiro')}>
                <Tooltip content="Financeiro / Fiscal" disabled={estaExpandido || ehMobile}>
                  <Link
                    to="/admin/financeiro"
                    onClick={fecharDrawerSeMobile}
                    className={`w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg transition-all ${
                      isAtivo('/admin/financeiro')
                        ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <IconeBox>💰</IconeBox>
                    <Label><span className="font-semibold text-sm">Financeiro / Fiscal</span></Label>
                  </Link>
                </Tooltip>
              </ItemFull>

              {/* Analytics & Relatórios */}
              <ItemFull ativo={isAtivo('/admin/analytics')}>
                <Tooltip content="Analytics" disabled={estaExpandido || ehMobile}>
                  <Link
                    to="/admin/analytics"
                    onClick={fecharDrawerSeMobile}
                    className={`w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg transition-all ${
                      isAtivo('/admin/analytics')
                        ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <IconeBox>📈</IconeBox>
                    <Label><span className="font-semibold text-sm">Analytics</span></Label>
                  </Link>
                </Tooltip>
              </ItemFull>

              {/* Auditoria */}
              <ItemFull ativo={isAtivo('/admin/auditoria')}>
                <Tooltip content="Auditoria" disabled={estaExpandido || ehMobile}>
                  <Link
                    to="/admin/auditoria"
                    onClick={fecharDrawerSeMobile}
                    className={`w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg transition-all ${
                      isAtivo('/admin/auditoria')
                        ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 font-semibold'
                        : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <IconeBox>📋</IconeBox>
                    <Label><span className="font-semibold text-sm">Auditoria</span></Label>
                  </Link>
                </Tooltip>
              </ItemFull>

              {/* Equipe & Permissões */}
              {ehSuperUser && (
                <ItemFull ativo={isAtivo('/admin/usuarios')} corAtiva="bg-purple-100 dark:bg-purple-900/40">
                  <Tooltip content="Equipe & Permissões" disabled={estaExpandido || ehMobile}>
                    <Link
                      to="/admin/usuarios"
                      onClick={fecharDrawerSeMobile}
                      className={`w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg transition-all ${
                        isAtivo('/admin/usuarios')
                          ? 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 font-semibold'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <IconeBox>🛡️</IconeBox>
                      <Label><span className="font-semibold text-sm">Equipe & Permissões</span></Label>
                    </Link>
                  </Tooltip>
                </ItemFull>
              )}
            </div>
          ) : (
            <nav className="flex flex-col p-2 space-y-1">
              {menuCliente.map((item) => (
                <ItemFull key={item.rota} ativo={isAtivo(item.rota)}>
                  <Tooltip content={item.nome} disabled={estaExpandido || ehMobile}>
                    <Link
                      to={item.rota}
                      onClick={fecharDrawerSeMobile}
                      className={`w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg text-sm font-medium transition-all ${
                        isAtivo(item.rota)
                          ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
                          : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <IconeBox>{item.icone}</IconeBox>
                      <Label><span className="text-sm font-medium">{item.nome}</span></Label>
                    </Link>
                  </Tooltip>
                </ItemFull>
              ))}
            </nav>
          )}
        </div>

        {/* ============ RODAPÉ: TEMA + SAIR ============ */}
        {/* ✅ FIX: agora usa IconeBox (mesma caixa w-8 h-8, text-xl)
            e justify-start, igual aos itens de navegação acima */}
        <div className="flex flex-col border-t border-gray-200 dark:border-slate-700 p-2 space-y-1 flex-shrink-0">
          <ItemFull>
            <Tooltip content={theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'} disabled={estaExpandido || ehMobile}>
              <button
                type="button"
                onClick={toggleTheme}
                className="w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all"
              >
                <IconeBox>{theme === 'dark' ? '☀️' : '🌙'}</IconeBox>
                <Label><span>{theme === 'dark' ? 'Modo Claro' : 'Modo Escuro'}</span></Label>
              </button>
            </Tooltip>
          </ItemFull>

          <ItemFull>
            <Tooltip content="Sair" disabled={estaExpandido || ehMobile}>
              <button
                type="button"
                onClick={() => setConfirmarSaidaAberto(true)}
                className="w-full flex flex-nowrap items-center justify-start px-4 py-2.5 md:py-3 rounded-lg transition-all text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                <IconeBox>🚪</IconeBox>
                <Label><span className="font-semibold text-sm">Sair</span></Label>
              </button>
            </Tooltip>
          </ItemFull>
        </div>

        <ItemFull>
          <Tooltip content="Meu Perfil" disabled={estaExpandido || ehMobile}>
            <Link
              to="/cliente/perfil"
              onClick={fecharDrawerSeMobile}
              className="w-full flex flex-nowrap items-center justify-start px-4 pt-3 pb-6 md:pb-3 border-t border-gray-200 dark:border-slate-700 hover:bg-gray-100 dark:hover:bg-slate-800 transition-all flex-shrink-0"
            >
              <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center">
                <AvatarCirculo tamanho={estaExpandido ? 'w-9 h-9' : 'w-8 h-8'} />
              </div>
              <div
                className={`grid overflow-hidden transition-all duration-300 ease-in-out ${
                  estaExpandido ? 'grid-cols-[1fr] opacity-100 ml-3' : 'grid-cols-[0fr] opacity-0 ml-0'
                }`}
              >
                <div className="overflow-hidden whitespace-nowrap min-w-0">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{usuarioNome}</p>
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{usuarioEmail}</p>
                </div>
              </div>
            </Link>
          </Tooltip>
        </ItemFull>
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setDrawerAberto(!drawerAberto)}
        className="md:hidden fixed top-3 left-3 z-[70] p-1.5 rounded-lg text-white hover:opacity-90 transition-opacity"
        style={{ backgroundColor: THEME.colors.primary }}
      >
        <span className="text-xl">{drawerAberto ? '✕' : '☰'}</span>
      </button>

      <div
        onClick={() => setDrawerAberto(false)}
        className={`md:hidden fixed inset-0 bg-black/40 z-[50] transition-opacity duration-300 ${
          drawerAberto ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <div
        className={`md:hidden fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 z-[60] overflow-hidden shadow-lg transition-transform duration-300 ease-in-out pt-16 ${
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
        className={`hidden md:flex flex-col h-full overflow-hidden transition-all duration-300 border-r border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${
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
