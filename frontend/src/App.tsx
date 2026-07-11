import AceitarConvitePage from './pages/AceitarConvitePage';
import { useState } from 'react'
import { Usuario } from './types/cobranca'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import { ToastProvider } from './contexts/ToastContext'
import { ThemeProvider } from './contexts/ThemeContext'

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
  
  // 👉 Atualiza o usuário em memória (Header, etc.) sem precisar relogar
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

  return (
    <ThemeProvider>
      <ToastProvider>
        {(() => {
          // Link de recuperação tem prioridade sobre qualquer outro estado
          if (resetToken) {
            return <ResetPasswordPage token={resetToken} onConcluido={limparResetToken} />
          }
          if (!usuario) {
            return <LoginPage onLogin={handleLogin} />
          }
          return (
            <DashboardPage
              usuario={usuario}
              onLogout={handleLogout}
              onAtualizarUsuario={handleAtualizarUsuario}
            />
          )
        })()}
      </ToastProvider>
    </ThemeProvider>
  )
}
