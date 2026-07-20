import { CookieConsent } from './components/CookieConsent';
import AceitarConvitePage from './pages/AceitarConvitePage';
import { useState } from 'react'
import { Usuario } from './types/cobranca'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import { ToastProvider } from './contexts/ToastContext'
import { ThemeProvider } from './contexts/ThemeContext'
import Sidebar from './components/Sidebar'

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const saved = localStorage.getItem('usuario')
    return saved ? JSON.parse(saved) : null
  })
  
  // 👉 Detecta se o link veio do email de recuperação de senha (?resetToken=xxx)
  const [resetToken, setResetToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('resetToken')
  })

  // 👉 Detecta se o link veio do email de CONVITE VIP (?token=xxx)
  const [inviteToken, setInviteToken] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('token')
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
  
  const limparResetToken = () => {
    setResetToken(null)
    window.history.replaceState({}, '', window.location.pathname)
  }

  // Limpa a URL após o cliente aceitar o convite
  const limparInviteToken = () => {
    setInviteToken(null)
    window.history.replaceState({}, '', window.location.pathname)
  }

  return (
    <ThemeProvider>
      <ToastProvider>
        {(() => {
          // 1. Link de recuperação de senha
          if (resetToken) {
            return <ResetPasswordPage token={resetToken} onConcluido={limparResetToken} />
          }
          // 2. Link de convite VIP (Patch #3)
          if (inviteToken) {
            return <AceitarConvitePage token={inviteToken} onConcluido={limparInviteToken} />
          }
          // 3. Tela de Login (se não estiver logado)
          if (!usuario) {
            return <LoginPage onLogin={handleLogin} />
          }
          // 4. Dashboard (logado)
          return (
            <DashboardPage
              usuario={usuario}
              onLogout={handleLogout}
              onAtualizarUsuario={handleAtualizarUsuario}
            />
          )
        })()}
      </ToastProvider>
      <CookieConsent />
    </ThemeProvider>
  )
}
