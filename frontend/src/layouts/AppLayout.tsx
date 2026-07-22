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
    <div className="flex h-dvh overflow-hidden bg-white dark:bg-slate-900 overscroll-none">
      {/* ============ SIDEBAR ============ */}
      <Sidebar
        usuarioNome={usuario?.nome || 'Usuário'}
        usuarioEmail={usuario?.email || 'user@email.com'}
        usuarioFotoUrl={usuario?.fotoUrl}
        isAdmin={usuario?.role === 'gestor'}
        onLogout={onLogout}
      />
      {/* ============ CONTEÚDO PRINCIPAL COM ROTAS ============ */}
      {/* overscroll-y-contain trava o efeito "elástico" de rolar além do topo/fim,
          que fazia o conteúdo passar por cima do Header e disparar o gesto
          nativo de pull-to-refresh do navegador/PWA sem nunca completar. */}
      <main className="flex-1 h-full overflow-y-auto overscroll-y-contain">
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
