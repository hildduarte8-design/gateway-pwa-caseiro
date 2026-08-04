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
import AppLayout from './layouts/AppLayout'
import PrimeiroAcessoPage from './pages/PrimeiroAcessoPage'

// ============================================================
// WRAPPER COMPONENTS — EXTRAEM QUERY PARAMS COM useSearchParams()
// Isso resolve o bug do "Link Inválido" onde window.location.search
// estava vazio no mount do componente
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

  // ============================================================
  // 🔧 REGISTRAR SERVICE WORKER + PWA
  // 🔒 CORREÇÃO MEMORY LEAK: o setInterval agora é guardado numa
  // variável no escopo do useEffect, permitindo que o cleanup
  // (retorno da função) sempre consiga limpá-lo com clearInterval,
  // mesmo tendo sido criado dentro do .then() assíncrono.
  // ============================================================
  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | undefined

    // Registrar Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/service-worker.js', { scope: '/' })
        .then((registration) => {
          console.log('✅ Service Worker registrado:', registration)

          // Verificar updates a cada 1 hora
          intervalId = setInterval(() => {
            registration.update()
          }, 1000 * 60 * 60)
        })
        .catch((err) => {
          console.error('❌ Erro ao registrar Service Worker:', err)
        })
    }

    // Garantir que manifest.json está linkado
    const linkManifest = document.querySelector('link[rel="manifest"]')
    if (!linkManifest) {
      const link = document.createElement('link')
      link.rel = 'manifest'
      link.href = '/manifest.json'
      document.head.appendChild(link)
    }

    // Adicionar theme-color se não existir
    const metaTheme = document.querySelector('meta[name="theme-color"]')
    if (!metaTheme) {
      const meta = document.createElement('meta')
      meta.name = 'theme-color'
      meta.content = '#4f46e5'
      document.head.appendChild(meta)
    }

    // 🔒 Cleanup: limpa o interval ao desmontar o componente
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

  // Pra onde o usuário logado deve ir por padrão
  const destinoPosLogin = usuario?.role === 'gestor' ? '/admin' : '/cliente/inicio'

  return (
    <ThemeProvider>
      <ToastProvider>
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

          {/* ============ ROTAS PROTEGIDAS ============ */}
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
      </ToastProvider>
    </ThemeProvider>
  )
}
