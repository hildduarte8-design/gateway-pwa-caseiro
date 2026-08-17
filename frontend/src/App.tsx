import { CookieConsent } from './components/CookieConsent'
import { Routes, Route, Navigate, useSearchParams } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { Usuario } from './types/cobranca'
import { getDestinoPorCargo } from './utils/formatters'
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
import { cacheService } from './services/cache'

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

  // 👑 Injeção de Meta Tags / Manifest
  useEffect(() => {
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

  // 👑 Sentinela de Verificação de Atualizações (Alimenta o Sininho no Header)
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

    const checarAtualizacoes = () => {
      navigator.serviceWorker.getRegistration().then((reg) => {
        if (reg) reg.update()
      })
    }

    // Checa atualizações a cada 15 minutos e sempre que o usuário retornar à aba
    const interval = setInterval(checarAtualizacoes, 15 * 60 * 1000)
    window.addEventListener('focus', checarAtualizacoes)

    return () => {
      clearInterval(interval)
      window.removeEventListener('focus', checarAtualizacoes)
    }
  }, [])

  const handleLogin = (u: Usuario, token: string) => {
    cacheService.limpar() // Zera resíduos de sessões anteriores
    setUsuario(u)
    localStorage.setItem('usuario', JSON.stringify(u))
    localStorage.setItem('token', token)
  }

  const handleLogout = () => {
    cacheService.limpar() // Zera 100% dos dados salvos na memória RAM
    setUsuario(null)
    localStorage.removeItem('usuario')
    localStorage.removeItem('token')
    sessionStorage.clear()
  }

  const handleAtualizarUsuario = (dadosParciais: Partial<Usuario>) => {
    setUsuario((atual) => {
      if (!atual) return atual
      const atualizado = { ...atual, ...dadosParciais }
      localStorage.setItem('usuario', JSON.stringify(atualizado))
      return atualizado
    })
  }

  // Tratamento seguro do cargo convertendo para string
  const userRole = String(usuario?.role || '')
  const destinoPosLogin = getDestinoPorCargo(userRole)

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

              {/* 👑 Rota Raiz Inteligente */}
              <Route
                path="/"
                element={
                  usuario ? (
                    <Navigate to={destinoPosLogin} replace />
                  ) : (
                    <Navigate to="/login" replace />
                  )
                }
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
          </div>
        </PermissionsProvider>
      </ToastProvider>
    </ThemeProvider>
  )
}
