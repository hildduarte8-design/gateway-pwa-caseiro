import { THEME } from '../config/theme';
import { useState } from 'react'
import { Usuario } from '../types/cobranca'
import { useTheme } from '../contexts/ThemeContext'

interface HeaderProps {
  usuario: Usuario
  onLogout: () => void
  paginaAtual: string
  onNavegar: (pagina: string) => void
}

export default function Header({ usuario, onLogout, paginaAtual, onNavegar }: HeaderProps) {
  const [menuAberto, setMenuAberto] = useState(false)
  const { theme, toggleTheme } = useTheme()

  const navegar = (pagina: string) => {
    onNavegar(pagina)
    setMenuAberto(false)
  }

  const menuItems = [
    { id: 'dashboard', icone: '📊', label: 'Início' },
    { id: 'faturas', icone: '🧾', label: 'Minhas Faturas' },
    { id: 'plano', icone: '💼', label: 'Meu Plano' },
    { id: 'perfil', icone: '👤', label: 'Meu Perfil' },
    { id: 'suporte', icone: '🎧', label: 'Falar com a Agência' },
  ]

  const isGestor = usuario.role === 'gestor'

  return (
    <>
      {/* Header fixo */}
      <header className="bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-lg sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          {/* Logo + hambúrguer */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMenuAberto(!menuAberto)}
              className="p-2 rounded-lg hover:bg-indigo-700 transition"
            >
              <div className="space-y-1.5">
                <span className={`block w-6 h-0.5 bg-white transition-all ${menuAberto ? 'rotate-45 translate-y-2' : ''}`} />
                <span className={`block w-6 h-0.5 bg-white transition-all ${menuAberto ? 'opacity-0' : ''}`} />
                <span className={`block w-6 h-0.5 bg-white transition-all ${menuAberto ? '-rotate-45 -translate-y-2' : ''}`} />
              </div>
            </button>
            <div className="flex items-center gap-2">
              <span className="text-2xl">👑</span>
              <div>
                <h1 className="text-xl font-bold leading-tight">{THEME.appName}</h1>
                <p className="text-indigo-100 text-xs">Sistema de Cobranças</p>
              </div>
            </div>
          </div>

          {/* Avatar + nome (Sem o botão de tema aqui no topo) */}
          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="font-semibold text-sm">{usuario.nome || 'Usuário'}</p>
              <p className="text-xs text-indigo-100">{usuario.email}</p>
            </div>
            <div className="w-10 h-10 rounded-full bg-indigo-400 flex items-center justify-center font-bold text-lg overflow-hidden border-2 border-indigo-300">
              {usuario.fotoUrl ? (
                <img src={usuario.fotoUrl} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                (usuario.nome || 'U').charAt(0).toUpperCase()
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Overlay escuro */}
      {menuAberto && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setMenuAberto(false)}
        />
      )}

      {/* Menu lateral */}
      <div className={`fixed top-0 left-0 h-full w-72 bg-white dark:bg-slate-900 shadow-2xl z-50 transform transition-transform duration-300 flex flex-col ${menuAberto ? 'translate-x-0' : '-translate-x-full'}`}>
        
        {/* Topo do menu */}
        <div className="bg-gradient-to-r from-indigo-600 to-blue-600 p-6">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-full bg-indigo-400 flex items-center justify-center font-bold text-2xl overflow-hidden border-2 border-white">
              {usuario.fotoUrl ? (
                <img src={usuario.fotoUrl} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                (usuario.nome || 'U').charAt(0).toUpperCase()
              )}
            </div>
            <div className="text-white">
              <p className="font-bold">{usuario.nome || 'Usuário'}</p>
              <p className="text-xs text-indigo-100">{usuario.email}</p>
            </div>
          </div>
        </div>

        {/* Corpo do menu (com scroll se a tela for pequena) */}
        <div className="flex-1 overflow-y-auto">
          <nav className="p-4 space-y-1">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navegar(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition font-medium ${
                  paginaAtual === item.id
                    ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border-l-4 border-indigo-600'
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="text-xl">{item.icone}</span>
                <span>{item.label}</span>
              </button>
            ))}

            {/* 👑 Item exclusivo do gestor/admin */}
            {isGestor && (
              <div className="pt-3 mt-3 border-t border-gray-200 dark:border-slate-800">
                <p className="px-4 pb-1 text-xs font-bold text-gray-400 uppercase tracking-wide">Administração</p>
                <button
                  onClick={() => navegar('admin')}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition font-medium ${
                    paginaAtual === 'admin'
                      ? 'bg-amber-50 dark:bg-amber-900/30 text-amber-700 dark:text-amber-500 border-l-4 border-amber-500'
                      : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xl">👑</span>
                  <span>Painel Admin</span>
                </button>
              </div>
            )}
          </nav>
        </div>

        {/* Rodapé do Menu (Controle de Tema e Logout) */}
        <div className="p-4 border-t border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-900">
          
          {/* 👉 Botão de Alternar Tema (Modo Escuro / Claro) */}
          <button
            onClick={toggleTheme}
            className="w-full flex flex-col items-center justify-center gap-1 px-4 py-3 mb-3 rounded-xl bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700 transition border border-gray-200 dark:border-slate-700 shadow-sm"
          >
            <div className="flex items-center gap-2 font-bold text-sm">
              <span className="text-xl">{theme === 'dark' ? '☀️' : '🌙'}</span>
              <span>{theme === 'dark' ? 'Modo Normal' : 'Modo Escuro'}</span>
            </div>
            <span className="text-xs text-gray-400 dark:text-gray-500">
              {theme === 'dark' ? 'Alternar para visual claro' : 'Alternar para visual noturno'}
            </span>
          </button>

          {/* Logout */}
          <button
            onClick={() => { onLogout(); setMenuAberto(false) }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition font-medium"
          >
            <span className="text-xl">🚪</span>
            <span>Sair da conta</span>
          </button>
        </div>

      </div>
    </>
  )
}
