import { Routes, Route, Navigate } from 'react-router-dom'
import { Usuario } from '../types/cobranca'
import Sidebar from '../components/Sidebar'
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
    <div className="relative flex h-dvh w-full overflow-hidden bg-white dark:bg-slate-900 overscroll-none">
      {/* ============ SIDEBAR (FLUTUANTE) ============ */}
      <Sidebar
        usuarioNome={usuario?.nome || 'Usuário'}
        usuarioEmail={usuario?.email || 'user@email.com'}
        usuarioFotoUrl={usuario?.fotoUrl}
        isAdmin={String(usuario?.role) === 'gestor' || String(usuario?.role) === 'admin'}
        usuarioRole={usuario?.role}
        onLogout={onLogout}
      />

      {/* ============ CONTEÚDO PRINCIPAL (COM PADDING RESPEITANDO A SIDEBAR RECOLHIDA) ============ */}
      <main className="flex-1 w-full h-full overflow-y-auto overscroll-y-contain md:pl-20 transition-all duration-300">
        <Routes>
          {/* Admin Panel */}
          <Route path="/admin/*" element={<AdminPage />} />
          
          {/* ⚙️ Central de Configurações & Personalização */}
          <Route 
            path="/configuracoes" 
            element={<ConfiguracoesPage usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} />} 
          />

          {/* Cliente - Dashboard e subrotas */}
          <Route path="/cliente/*" element={<DashboardPage usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} onLogout={onLogout} />} />
          
          {/* Redireciona root pra cliente/inicio */}
          <Route path="/" element={<Navigate to="/cliente/inicio" replace />} />
          
          {/* Catch-all */}
          <Route path="*" element={<Navigate to="/cliente/inicio" replace />} />
        </Routes>
      </main>
    </div>
  )
}
