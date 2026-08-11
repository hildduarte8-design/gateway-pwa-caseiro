import { CookieConsent } from './components/CookieConsent'
import { Routes, Route, Navigate, useSearchParams } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Usuario } from './types/cobranca'
import LoginPage from './pages/LoginPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import AceitarConvitePage from './pages/AceitarConvitePage'
import { TermosPage } from './pages/TermosPage'
import { PrivacidadePage } from './pages/PrivacidadePage'
import { ToastProvider } from './contexts/ToastContext'
import { ThemeProvider } from './contexts/ThemeContext'
import { PermissionsProvider } from './contexts/PermissionsContext'
import AppLayout from './layouts/AppLayout'
import PrimeiroAcessoPage from './pages/PrimeiroAcessoPage'
import { AtualizacaoApp } from './components/AtualizacaoApp'

function ResetPasswordRoute({ onConcluido }: { onConcluido: () => void }) {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('resetToken') || ''
  return <ResetPasswordPage token={token} onConcluido={onConcluido} />
}

function PrimeiroAcessoRoute({
  usuario,
  handleLogin,
  destinoPosLogin,
}: {
  usuario: Usuario | null
  handleLogin: (u: Usuario, token: string) => void
  destinoPosLogin: string
}) {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''

  return usuario ? (
    <Navigate to={destinoPosLogin} replace />
  ) : (
    <PrimeiroAcessoPage token={token} onLogin={handleLogin} />
  )
}

function AceitarConviteRoute({ onConcluido }: { onConcluido: () => void }) {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  return <AceitarConvitePage token={token} onConcluido={onConcluido} />
}

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const saved = localStorage.getItem('usuario')
    return saved ? JSON.parse(saved) : null
  })

  useEffect(() => {
    // ❌ Removido o registro manual do Service Worker que causava o loop.
    // Agora o <AtualizacaoApp /> gerencia isso sozinho e com inteligência.

    const linkManifest = document.querySelector('link[rel="manifest"]')
    if (!linkManifest) {
      const link = document.createElement('link')
      link.rel = 'manifest'
      link.href = '/manifest.json'
      document.head.appendChild(link)
    }

    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (!metaTheme) {
      const meta = document.createElement('meta')
      meta.name = 'theme-color'
      meta.content = '#4f46e5'
      document.head.appendChild(meta)
    }
  }, [])

  const handleLogin = (u: Usuario, token: string) => {
    setUsuario(u)
    localStorage.setItem('usuario', JSON.stringify(u))
    localStorage.setItem('token', token)
  }

  const handleLogout = () => {
    setUsuario(null)
    localStorage.removeItem('usuario')
    localStorage.removeItem('token')
  }

  const handleAtualizarUsuario = (dadosParciais: Partial<Usuario>) => {
    setUsuario((atual) => {
      if (!atual) return atual
      const atualizado = { ...atual, ...dadosParciais }
      localStorage.setItem('usuario', JSON.stringify(atualizado))
      return atualizado
    })
  }

  // Função centralizada para definir a rota inicial de cada cargo
const getDestinoPorCargo = (role: string) => {
  switch (role) {
    case 'admin':
    case 'gestor':
      return '/admin';
    case 'financeiro':
      return '/financeiro'; // Nova rota que você irá criar
    case 'atendente':
      return '/atendente';  // Nova rota que você irá criar
    case 'cliente':
      return '/cliente/inicio';
    default:
      return '/login'; // Fallback de segurança
  }
};

  // Tratamento seguro do cargo convertendo para string
  const userRole = String(usuario?.role || '')
  const destinoPosLogin = (userRole === 'gestor' || userRole === 'admin') ? '/admin' : '/cliente/inicio'

  return (
    <ThemeProvider>
      <ToastProvider>
        <PermissionsProvider>
          <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
            <Routes>
              <Route path="/termos" element={<TermosPage />} />
              <Route path="/privacidade" element={<PrivacidadePage />} />

              <Route
                path="/login"
                element={
                  usuario ? (
                    <Navigate to={destinoPosLogin} replace />
                  ) : (
                    <LoginPage onLogin={handleLogin} />
                  )
                }
              />

              <Route
                path="/reset-password"
                element={<ResetPasswordRoute onConcluido={() => (window.location.href = '/login')} />}
              />

              <Route
                path="/primeiro-acesso"
                element={
                  <PrimeiroAcessoRoute
                    usuario={usuario}
                    handleLogin={handleLogin}
                    destinoPosLogin={destinoPosLogin}
                  />
                }
              />

              <Route
                path="/aceitar-convite"
                element={<AceitarConviteRoute onConcluido={() => (window.location.href = '/login')} />}
              />

              <Route
                path="/*"
                element={
                  usuario ? (
                    <AppLayout
                      usuario={usuario}
                      onLogout={handleLogout}
                      onAtualizarUsuario={handleAtualizarUsuario}
                    />
                  ) : (
                    <Navigate to="/login" replace />
                  )
                }
              />
            </Routes>

            <CookieConsent />
            
            {/* 👑 Sentinela de Atualização PWA Global */}
            <AtualizacaoApp />
          </div>
        </PermissionsProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
