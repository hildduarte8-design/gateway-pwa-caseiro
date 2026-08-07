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
import { PermissionsProvider } from './contexts/PermissionsContext' // ✅ Nosso novo provedor de permissões
import AppLayout from './layouts/AppLayout'
import PrimeiroAcessoPage from './pages/PrimeiroAcessoPage'

// ============================================================
// WRAPPER COMPONENTS — EXTRAEM QUERY PARAMS COM useSearchParams()
// ============================================================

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

// ============================================================
// APP PRINCIPAL
// ============================================================
export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const saved = localStorage.getItem('usuario')
    return saved ? JSON.parse(saved) : null
  })

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | undefined

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/service-worker.js', { scope: '/' })
        .then((registration) => {
          intervalId = setInterval(() => {
            registration.update()
          }, 1000 * 60 * 60)
        })
        .catch((err) => {
          console.error('❌ Erro ao registrar Service Worker:', err)
        })
    }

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

    return () => {
      if (intervalId) {
        clearInterval(intervalId)
      }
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

  // 👑 Destino padrão para /admin se for gestor ou admin
  const destinoPosLogin = (usuario?.role === 'gestor' || usuario?.role === 'admin') ? '/admin' : '/cliente/inicio'

  return (
    <ThemeProvider>
      <ToastProvider>
        {/* Envolvemos a árvore com o PermissionsProvider repassando o cargo atual do usuário */}
        <PermissionsProvider role={usuario?.role}>
          <Routes>
            {/* ============ ROTAS PÚBLICAS ============ */}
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

            {/* ============ ROTAS PROTEGIDAS (GERENCIADAS PELO LAYOUT) ============ */}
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
        </PermissionsProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
