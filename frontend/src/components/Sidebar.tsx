import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

interface SidebarProps {
  onLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onLogout }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const isActive = (path: string) => location.pathname.startsWith(path);

  // ============================================================
  // ✅ NOVO: Navegar pra /admin (AdminPage controla as abas)
  // ============================================================
  const goToAdmin = () => {
    navigate('/admin');
    setIsOpen(false);
  };

  return (
    <>
      {/* ============ BOTÃO MENU MOBILE ============ */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2 rounded-lg bg-blue-600 text-white md:hidden hover:bg-blue-700"
      >
        ☰
      </button>

      {/* ============ OVERLAY MOBILE ============ */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* ============ SIDEBAR ============ */}
      <aside
        className={`fixed left-0 top-0 h-screen w-64 bg-white dark:bg-slate-800 border-r border-gray-200 dark:border-slate-700 transition-transform z-40 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } md:static md:translate-x-0`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-gray-200 dark:border-slate-700">
          <h1 className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            👑 Gateway Imperial
          </h1>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Gestão de Cobranças</p>
        </div>

        {/* Navegação */}
        <nav className="p-4 space-y-2">
          {/* Dashboard do Cliente */}
          <Link
            to="/dashboard"
            onClick={() => setIsOpen(false)}
            className={`w-full text-left px-4 py-3 rounded-lg font-medium transition ${
              isActive('/dashboard')
                ? 'bg-blue-600 text-white'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700'
            }`}
          >
            📊 Painel Cliente
          </Link>

          {/* Administração - UMA PÁGINA COM ABAS */}
          {/* ✅ REMOVIDAS rotas duplicadas: /admin/clientes, /admin/auditoria, /admin/desativados, /admin/servicos */}
          <button
            onClick={goToAdmin}
            className={`w-full text-left px-4 py-3 rounded-lg font-medium transition ${
              isActive('/admin')
                ? 'bg-blue-600 text-white'
                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-700'
            }`}
          >
            👑 Painel Admin
          </button>

          {/* Nota: Dentro de /admin, use os botões de abas para navegar */}
          {isActive('/admin') && (
            <div className="ml-4 text-xs text-gray-500 dark:text-gray-400 mt-2 p-2 bg-gray-50 dark:bg-slate-700 rounded">
              💡 Use os botões de abas na tela para navegar entre Clientes, Auditoria, Serviços, etc.
            </div>
          )}

          {/* Divisor */}
          <hr className="my-4 border-gray-200 dark:border-slate-700" />

          {/* Logout */}
          <button
            onClick={onLogout}
            className="w-full text-left px-4 py-3 rounded-lg font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
          >
            🚪 Sair
          </button>
        </nav>

        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900">
          <p className="text-xs text-gray-500 dark:text-gray-400">
            v1.0 | Sistema de Cobranças
          </p>
        </div>
      </aside>
    </>
  );
};
