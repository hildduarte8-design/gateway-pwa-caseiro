import { Routes, Route, Navigate } from 'react-router-dom'
import { useState } from 'react'
import { Usuario } from './types/cobranca'
import LoginPage from './pages/LoginPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import AceitarConvitePage from './pages/AceitarConvitePage'
import { PrivacidadePage } from './pages/PrivacidadePage'
import { ToastProvider } from './contexts/ToastContext'
import { ThemeProvider } from './contexts/ThemeContext'
import AppLayout from './layouts/AppLayout'
import PrimeiroAcessoPage from './pages/PrimeiroAcessoPage'

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const saved = localStorage.getItem('usuario')
    return saved ? JSON.parse(saved) : null
  })

  const handleLogin = (u: Usuario, token: string) => {
    setUsuario(u)import { Routes, Route, Navigate } from 'react-router-dom'
import { useState } from 'react'
import { Usuario } from './types/cobranca'
import LoginPage from './pages/LoginPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import AceitarConvitePage from './pages/AceitarConvitePage'
import { PrivacidadePage } from './pages/PrivacidadePage'
import { ToastProvider } from './contexts/ToastContext'
import { ThemeProvider } from './contexts/ThemeContext'
import AppLayout from './layouts/AppLayout'
import PrimeiroAcessoPage from './pages/PrimeiroAcessoPage'

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const saved = localStorage.getItem('usuario')
    return saved ? JSON.parse(saved) : null
  })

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
          <Route path="/privacidade" element={<PrivacidadePage />} />

          <Route
            path="/login"
            element={
              usuario
                ? <Navigate to={destinoPosLogin} replace />
                : <LoginPage onLogin={handleLogin} />
            }
          />

          <Route
            path="/reset-password"
            element={
              <ResetPasswordPage
                token={new URLSearchParams(window.location.search).get('resetToken') || ''}
                onConcluido={() => window.location.href = '/login'}
              />
            }
          />

          <Route
            path="/primeiro-acesso"
            element={
              usuario
                ? <Navigate to={destinoPosLogin} replace />
                : (
                  <PrimeiroAcessoPage
                    token={new URLSearchParams(window.location.search).get('token') || ''}
                    onLogin={handleLogin}
                  />
                )
            }
          />

          <Route
            path="/aceitar-convite"
            element={
              <AceitarConvitePage
                token={new URLSearchParams(window.location.search).get('token') || ''}
                onConcluido={() => window.location.href = '/login'}
              />
            }
          />

          {/* ============ ROTAS PROTEGIDAS ============ */}
          <Route
            path="/*"
            element={
              usuario
                ? (
                  <AppLayout
                    usuario={usuario}
                    onLogout={handleLogout}
                    onAtualizarUsuario={handleAtualizarUsuario}
                  />
                )
                : <Navigate to="/login" replace />
            }
          />
        </Routes>
      </ToastProvider>
    </ThemeProvider>
  )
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
          {/* A árvore de rotas é SEMPRE a mesma. Só o elemento muda. */}
          <Route path="/privacidade" element={<PrivacidadePage />} />
          <Route
            path="/login"
            element={
              usuario
                ? <Navigate to={destinoPosLogin} replace />
                : <LoginPage onLogin={handleLogin} />
            }
          />
          <Route
            path="/reset-password"
            element={
              <ResetPasswordPage
                token={new URLSearchParams(window.location.search).get('resetToken') || ''}
                onConcluido={() => window.location.href = '/login'}
              />
            }
          />
          <Route
            path="/primeiro-acesso"
            element={
              <PrimeiroAcessoPage
                token={new URLSearchParams(window.location.search).get('token') || ''}
                onLogin={handleLogin}
              />
            }
          />
          <Route
            path="/aceitar-convite"
            element={
              <AceitarConvitePage
                token={new URLSearchParams(window.location.search).get('token') || ''}
                onConcluido={() => window.location.href = '/login'}
              />
            }
          />
          {/* ============ ROTAS PROTEGIDAS ============ */}
          <Route
            path="/*"
            element={
              usuario
                ? (
                  <AppLayout
                    usuario={usuario}
                    onLogout={handleLogout}
                    onAtualizarUsuario={handleAtualizarUsuario}
                  />
                )
                : <Navigate to="/login" replace />
            }
          />
        </Routes>
      </ToastProvider>
    </ThemeProvider>
  )
}
