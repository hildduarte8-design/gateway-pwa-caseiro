import { Routes, Route, Navigate } from 'react-router-dom'
import { Usuario } from '../types/cobranca'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import DashboardPage from '../pages/DashboardPage'
import AdminPage from '../pages/AdminPage'
import ConfiguracoesPage Pavge from '../pages/ConfiguracoesPage'

interface AppLayoutProps {
  usuario: Usuario
  onLogout: () => void
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

export default function AppLayout({ usuario, onLogout, onAtualizarUsuario }: AppLayoutProps) {
  return (
    <div className="relative h-dvh w-full overflow-hidden bg-white dark:bg-slate-900 overscroll-none">
      {/* 1. HEADER FIXO (z-40): Fica no topo de tudo, exibindo o sino e status sem cortes */}
      <Header />

      {/* 2. MÁSCARA DA BARRA DE ROLAGEM (z-35): Fica ATRÁS do Header, mas FRENTE do conteúdo principal */}
      <div className="fixed top-0 right-0 w-6 h-16 z-35 bg-white dark:bg-slate-900 pointer-events-none transition-colors" />

      {/* 3. ÁREA DE CONTEÚDO PRINCIPAL */}
      <div className="relative flex h-full w-full overflow-hidden">
        {/* Sidebar */}
        <Sidebar
          usuarioNome={usuario?.nome || 'Usuário'}
          usuarioEmail={usuario?.email || 'user@email.com'}
          usuarioFotoUrl={usuario?.fotoUrl}
          isAdmin={String(usuario?.role) === 'gestor' || String(usuario?.role) === 'admin'}
          usuarioRole={usuario?.role}
          onLogout={onLogout}
        />

        {/* Conteúdo Principal */}
        <main className="flex-1 w-full h-full overflow-y-auto overscroll-y-contain pt-16 md:pl-20 transition-all duration-300">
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
    </div>
  )
}
