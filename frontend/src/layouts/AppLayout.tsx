import { Routes, Route, Navigate, useNavigate } from 'react-router-dom'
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
  const navigate = useNavigate()

  // Captura token e URL da API das variáveis de ambiente / localStorage
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') || '' : ''
  const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || ''

  // Função central de navegação por rotas do sistema
  const handleNavegar = (tabOuRota: string) => {
    if (!tabOuRota) return

    if (tabOuRota === 'configuracoes') {
      navigate('/configuracoes')
    } else if (tabOuRota.startsWith('/')) {
      navigate(tabOuRota)
    } else {
      // Direciona as abas administrativas (clientes, financeiro, servicos, etc)
      navigate(`/admin/${tabOuRota}`)
    }
  }

  // Função disparada ao clicar em um cliente na busca global
  const handleSelecionarCliente = (cliente: any) => {
    // Dispara o evento global para abrir a ficha caso a tela de clientes já esteja montada
    window.dispatchEvent(new CustomEvent('selecionar-cliente-global', { detail: cliente }))
    
    // Navega para a rota de clientes passando os dados do cliente no estado da rota
    navigate('/admin/clientes', { state: { cliente } })
  }

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-white dark:bg-slate-900 overscroll-none">
      {/* HEADER FIXO SUPERIOR COM AS PROPS CONECTADAS */}
      <Header
        usuario={usuario}
        token={token}
        BACKEND_URL={BACKEND_URL}
        onNavegar={handleNavegar}
        onSelecionarCliente={handleSelecionarCliente}
      />

      {/* ÁREA DE CONTEÚDO PRINCIPAL */}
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
        <main className="flex-1 w-full h-full overflow-y-auto overscroll-y-contain pt-16 md:pl-20 transition-all duration-300 custom-scrollbar">
          <Routes>
            {/* Admin Panel */}
            <Route path="/admin/*" element={<AdminPage />} />

            {/* Central de Configurações & Personalização */}
            <Route
              path="/configuracoes"
              element={<ConfiguracoesPage usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} />}
            />

            {/* Cliente - Dashboard e subrotas */}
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
