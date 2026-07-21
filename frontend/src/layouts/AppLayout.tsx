import { Routes, Route, Navigate } from 'react-router-dom'
import { Usuario } from '../types/cobranca'
import Sidebar from '../components/Sidebar'
import DashboardPage from '../pages/DashboardPage'
import AdminPage from '../pages/AdminPage'

interface AppLayoutProps {
  usuario: Usuario
  onLogout: () => void
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

export default function AppLayout({ usuario, onLogout, onAtualizarUsuario }: AppLayoutProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-white dark:bg-slate-900">
      {/* ============ SIDEBAR ============ */}
      <Sidebar
        usuarioNome={usuario?.nome || 'Usuário'}
        usuarioEmail={usuario?.email || 'user@email.com'}
        usuarioFotoUrl={usuario?.fotoUrl}
        isAdmin={usuario?.role === 'gestor'}
        onLogout={onLogout}
      />
      {/* ============ CONTEÚDO PRINCIPAL COM ROTAS ============ */}
      <main className="flex-1 h-full overflow-y-auto">
        <Routes>
          {/* Admin Panel */}
          <Route path="/admin/*" element={<AdminPage />} />
          {/* Cliente - Dashboard e subroutas */}
          <Route path="/cliente/*" element={<DashboardPage usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} onLogout={onLogout} />} />
          {/* Redireciona root pra cliente/inicio */}
          <Route path="/" element={<Navigate to="/cliente/inicio" replace />} />
          {/* Catch-all: redireciona pra cliente se rota não existir */}
          <Route path="*" element={<Navigate to="/cliente/inicio" replace />} />
        </Routes>
      </main>
    </div>
  )
}
