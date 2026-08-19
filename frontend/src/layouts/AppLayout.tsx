import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { Usuario } from '../types/cobranca'
import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import DashboardPage from '../pages/DashboardPage'
import AdminPage from '../pages/AdminPage'
import ConfiguracoesPage from '../pages/ConfiguracoesPage'
import { API_BASE_URL } from '../config/api'

interface AppLayoutProps {
  usuario: Usuario
  onLogout: () => void
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

export default function AppLayout({ usuario, onLogout, onAtualizarUsuario }: AppLayoutProps) {
  const navigate = useNavigate()

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''

  const handleNavegar = (tabOuRota: string) => {
    if (!tabOuRota) return

    if (tabOuRota === 'configuracoes') {
      navigate('/configuracoes')
    } else if (tabOuRota === 'desativados') {
      navigate('/admin/clientes', { state: { aba: 'desativados' } })
    } else if (tabOuRota.startsWith('/')) {
      navigate(tabOuRota)
    } else {
      navigate(`/admin/${tabOuRota}`)
    }
  }

  const handleSelecionarCliente = (cliente: any) => {
    const isDesativado = cliente?.ativo === false || cliente?.status === 'INATIVO' || cliente?.desativado
    const abaAlvo = isDesativado ? 'desativados' : 'ativos'

    navigate('/admin/clientes', {
      state: {
        clienteSelecionado: cliente,
        aba: abaAlvo,
      },
    })

    // Dispara o evento global para abrir a ficha de detalhes no componente TabClientes
    window.dispatchEvent(new CustomEvent('selecionar-cliente-global', { detail: cliente }))
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('selecionar-cliente-global', { detail: cliente }))
    }, 120)
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-white dark:bg-slate-900 overscroll-none">
      <Header
        usuario={usuario}
        token={token}
        BACKEND_URL={API_BASE_URL}
        onNavegar={handleNavegar}
        onSelecionarCliente={handleSelecionarCliente}
      />

      <div className="relative flex h-full w-full overflow-hidden">
        <Sidebar
          usuarioNome={usuario?.nome || 'Usuário'}
          usuarioEmail={usuario?.email || 'user@email.com'}
          usuarioFotoUrl={usuario?.fotoUrl}
          isAdmin={String(usuario?.role) === 'gestor' || String(usuario?.role) === 'admin'}
          usuarioRole={usuario?.role}
          onLogout={onLogout}
        />

        <main className="flex-1 w-full h-full overflow-y-auto overscroll-y-contain pt-16 md:pl-20 transition-all duration-300 custom-scrollbar">
          <Routes>
            <Route path="/admin/*" element={<AdminPage />} />
            <Route
              path="/configuracoes"
              element={<ConfiguracoesPage usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} />}
            />
            <Route
              path="/cliente/*"
              element={
                <DashboardPage
                  usuario={usuario}
                  onAtualizarUsuario={onAtualizarUsuario}
                  onLogout={onLogout}
                />
              }
            />
            <Route path="/" element={<Navigate to="/cliente/inicio" replace />} />
            <Route path="*" element={<Navigate to="/cliente/inicio" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}
