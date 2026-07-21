import { CookieConsent } from './components/CookieConsent'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useState } from 'react'
import { Usuario } from './types/cobranca'
import LoginPage from './pages/LoginPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import AceitarConvitePage from './pages/AceitarConvitePage'
import { ToastProvider } from './contexts/ToastContext'
import { ThemeProvider } from './contexts/ThemeContext'
import AppLayout from './layouts/AppLayout'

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
    window.location.href = '/login'
  }

  const handleAtualizarUsuario = (dadosParciais: Partial<Usuario>) => {
    setUsuario((atual) => {
      if (!atual) return atual
      const atualizado = { ...atual, ...dadosParciais }
      localStorage.setItem('usuario', JSON.stringify(atualizado))
      return atualizado
    })
  }

  return (
    <ThemeProvider>
      <ToastProvider>
        <Routes>
          {/* ============ ROTAS PÚBLICAS ============ */}
          <Route path="/login" element={<LoginPage onLogin={handleLogin} />} />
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
            path="/aceitar-convite" 
            element={
              <AceitarConvitePage 
                token={new URLSearchParams(window.location.search).get('token') || ''} 
                onConcluido={() => window.location.href = '/login'} 
              />
            } 
          />

          {/* ============ ROTAS PROTEGIDAS ============ */}
          {usuario ? (
            <>
              <Route
                path="/*"
                element={
                  <AppLayout
                    usuario={usuario}
                    onLogout={handleLogout}
                    onAtualizarUsuario={handleAtualizarUsuario}
                  />
                }
              />
            </>
          ) : (
            <>
              {/* Se NÃO tá logado, redireciona pra /login */}
              <Route path="*" element={<Navigate to="/login" replace />} />
            </>
          )}
        </Routes>
        <CookieConsent />
      </ToastProvider>
    </ThemeProvider>
  )
}
