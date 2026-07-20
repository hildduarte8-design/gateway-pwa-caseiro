import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

interface SidebarProps {
  usuarioNome?: string
  usuarioEmail?: string
  isAdmin?: boolean // true = admin panel, false = cliente comum
}

export default function Sidebar({ usuarioNome = 'Usuário', usuarioEmail = 'user@email.com', isAdmin = false }: SidebarProps) {
  const [expandido, setExpandido] = useState(true)
  const [menuClienteAberto, setMenuClienteAberto] = useState(false)
  const [drawerAberto, setDrawerAberto] = useState(false)
  const location = useLocation()

  // Função auxiliar pra saber se rota tá ativa
  const isAtivo = (rota: string) => location.pathname === rota

  // ============ MENU CLIENTE (ITENS) ============
  const menuCliente = [
    { nome: 'Início', rota: '/cliente', icone: '🏠' },
    { nome: 'Minhas Faturas', rota: '/cliente/faturas', icone: '📄' },
    { nome: 'Meu Plano', rota: '/cliente/plano', icone: '📋' },
    { nome: 'Meu Perfil', rota: '/cliente/perfil', icone: '👤' },
    { nome: 'Falar com Agência', rota: '/cliente/suporte', icone: '💬' },
  ]

  // ============ VERSÃO: CLIENTE COMUM (SIMPLES E LIMPA) ============
  if (!isAdmin) {
    const conteudoClienteSimples = (
      <div className="flex flex-col h-full">
        {/* ============ SEÇÃO: USUÁRIO ============ */}
        <div className="p-4 border-b border-gray-200 dark:border-slate-700 space-y-2">
          <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-lg mx-auto">
            {usuarioNome.charAt(0).toUpperCase()}
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white text-center">{usuarioNome}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 text-center truncate">{usuarioEmail}</p>
        </div>

        {/* ============ MENU CLIENTE - SEM DROPDOWN, TUDO VISÍVEL ============ */}
        <nav className="flex-1 p-4 space-y-2">
          {menuCliente.map((item) => (
            <Link
              key={item.rota}
              to={item.rota}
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

        {/* ============ LOGOUT ============ */}
        <button
          onClick={() => {
            localStorage.removeItem('token')
            window.location.href = '/login'
          }}
          className="flex items-center gap-3 px-4 py-3 m-4 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 font-medium transition-all"
        >
          <span className="text-lg">🚪</span>
          <span>Sair</span>
        </button>
      </div>
    )

    return (
      <>
        {/* ============ HAMBURGER MENU (MOBILE ONLY) ============ */}
        <button
          onClick={() => setDrawerAberto(!drawerAberto)}
          className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
          title="Abrir menu"
        >
          <span className="text-2xl">{drawerAberto ? '✕' : '☰'}</span>
        </button>

        {/* ============ DRAWER (MOBILE) — GAVETA DESLIZANTE ============ */}
        {drawerAberto && (
          <>
            <div
              className="lg:hidden fixed inset-0 bg-black/40 z-30"
              onClick={() => setDrawerAberto(false)}
            />
            <div className="lg:hidden fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 z-40 overflow-y-auto shadow-lg">
              {conteudoClienteSimples}
            </div>
          </>
        )}

        {/* ============ SIDEBAR DESKTOP (SEMPRE EXPANDIDO PARA CLIENTE) ============ */}
        <aside className="hidden lg:flex flex-col w-64 border-r border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {conteudoClienteSimples}
        </aside>
      </>
    )
  }

  // ============ VERSÃO: ADMIN (COM PAINEL + MENU RECOLHÍVEL) ============
  const conteudoAdmin = (
    <div className="flex flex-col h-full">
      {/* ============ SEÇÃO: USUÁRIO ============ */}
      <div className={`p-4 border-b border-gray-200 dark:border-slate-700 transition-all ${
        expandido ? 'space-y-2' : 'text-center'
      }`}>
        <div className="w-10 h-10 rounded-full bg-indigo-600 flex items-center justify-center text-white font-bold text-lg mx-auto">
          {usuarioNome.charAt(0).toUpperCase()}
        </div>
        {expandido && (
          <>
            <p className="text-sm font-semibold text-gray-900 dark:text-white text-center">{usuarioNome}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center truncate">{usuarioEmail}</p>
          </>
        )}
      </div>

      {/* ============ SEÇÃO: ADMIN PANEL (TOPO) ============ */}
      <Link
        to="/admin"
        className={`flex items-center gap-3 px-4 py-3 mx-2 mt-4 rounded-lg transition-all ${
          isAtivo('/admin')
            ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300'
            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
        }`}
      >
        <span className="text-xl">👑</span>
        {expandido && <span className="font-semibold text-sm">Admin Panel</span>}
      </Link>

      {/* ============ SEÇÃO: CLIENTE (RECOLHÍVEL) ============ */}
      <div className="mt-2">
        <button
          onClick={() => setMenuClienteAberto(!menuClienteAberto)}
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

        {/* ITENS DO MENU CLIENTE (RECOLHÍVEL) */}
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

        {/* VERSÃO COLAPSADA: SÓ ICONE */}
        {menuClienteAberto && !expandido && (
          <div className="mt-1 space-y-1 px-2">
            {menuCliente.map((item) => (
              <Link
                key={item.rota}
                to={item.rota}
                title={item.nome}
                className={`flex justify-center py-2 rounded-lg transition-all ${
                  isAtivo(item.rota)
                    ? 'bg-indigo-100 dark:bg-indigo-900/40'
                    : 'hover:bg-gray-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="text-lg">{item.icone}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* SPACER */}
      <div className="flex-1" />

      {/* ============ SEÇÃO: LOGOUT ============ */}
      <button
        onClick={() => {
          localStorage.removeItem('token')
          window.location.href = '/login'
        }}
        className={`flex items-center gap-3 px-4 py-3 mx-2 mb-4 rounded-lg transition-all text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 ${
          expandido ? 'justify-start' : 'justify-center'
        }`}
      >
        <span className="text-xl">🚪</span>
        {expandido && <span className="font-semibold text-sm">Sair</span>}
      </button>
    </div>
  )

  return (
    <>
      {/* ============ HAMBURGER MENU (MOBILE ONLY) ============ */}
      <button
        onClick={() => setDrawerAberto(!drawerAberto)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors"
        title="Abrir menu"
      >
        <span className="text-2xl">{drawerAberto ? '✕' : '☰'}</span>
      </button>

      {/* ============ DRAWER (MOBILE) — GAVETA DESLIZANTE ============ */}
      {drawerAberto && (
        <>
          <div
            className="lg:hidden fixed inset-0 bg-black/40 z-30"
            onClick={() => setDrawerAberto(false)}
          />
          <div className="lg:hidden fixed left-0 top-0 h-full w-64 bg-white dark:bg-slate-900 border-r border-gray-200 dark:border-slate-800 z-40 overflow-y-auto shadow-lg">
            {conteudoAdmin}
          </div>
        </>
      )}

      {/* ============ SIDEBAR DESKTOP (RESPONSIVO) ============ */}
      <aside className={`hidden lg:flex flex-col transition-all duration-300 border-r border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 ${
        expandido ? 'w-64' : 'w-20'
      }`}>
        {conteudoAdmin}
      </aside>

      {/* ============ BOTÃO TOGGLE (DESKTOP ONLY) ============ */}
      <button
        onClick={() => setExpandido(!expandido)}
        className="hidden lg:flex fixed bottom-4 left-4 p-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors z-20"
        title={expandido ? 'Recolher' : 'Expandir'}
      >
        <span className={`text-xl transition-transform ${expandido ? 'rotate-180' : ''}`}>
          ◀
        </span>
      </button>
    </>
  )
}
