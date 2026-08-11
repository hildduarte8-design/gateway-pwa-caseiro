import { Routes, Route, Navigate } from 'react-router-dom'
import { Usuario } from '../types/cobranca'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import DashboardPage from '../pages/DashboardPage'
import AdminPage from '../pages/AdminPage'
import ConfiguracoesPage from '../pages/ConfiguracoesPage'

interface AppLayoutProps {
  usuario: Usuario
  onLogout: () => void
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

export default function AppLayout({ usuario, onLogout, onAtualizarUsuario }: AppLayoutProps) {
  return (
    <div className="flex flex-col h-dvh w-full overflow-hidden bg-white dark:bg-slate-900 overscroll-none">
      {/* ============ HEADER FIXO SUPERIOR (100% LARGURA) ============ */}
      <Header />

      {/* ============ ÁREA INFERIOR (SIDEBAR + CONTEÚDO) ============ */}
      <div className="relative flex flex-1 h-full overflow-hidden">
        {/* ============ SIDEBAR (ABAIXO DO HEADER) ============ */}
        <Sidebar
          usuarioNome={usuario?.nome || 'Usuário'}
          usuarioEmail={usuario?.email || 'user@email.com'}
          usuarioFotoUrl={usuario?.fotoUrl}
          isAdmin={String(usuario?.role) === 'gestor' || String(usuario?.role) === 'admin'}
          usuarioRole={usuario?.role}
          onLogout={onLogout}
        />

        {/* ============ CONTEÚDO PRINCIPAL (COM PADDING DA SIDEBAR) ============ */}
        <main className="flex-1 w-full h-full overflow-y-auto overscroll-y-contain md:pl-20 transition-all duration-300">
          <Routes>
            {/* Admin Panel */}
            <Route path="/admin/*" element={<AdminPage />} />
            
            {/* ⚙️ Central de Configurações & Personalização */}
            <Route 
              path="/configuracoes" 
              element={<ConfiguracoesPage usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} />} 
            />

            {/* Cliente - Dashboard e subroutas */}
            <Route path="/cliente/*" element={<DashboardPage usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} onLogout={onLogout} />} />
            
            {/* Redireciona root pra cliente/inicio */}
            <Route path="/" element={<Navigate to="/cliente/inicio" replace />} />
            
            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/cliente/inicio" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
