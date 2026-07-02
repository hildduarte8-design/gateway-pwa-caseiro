import { useState } from 'react'
import { Usuario } from './types/cobranca'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'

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

  // 👉 Atualiza o usuário em memória (Header, etc.) sem precisar relogar
  const handleAtualizarUsuario = (dadosParciais: Partial<Usuario>) => {
    setUsuario((atual) => {
      if (!atual) return atual
      const atualizado = { ...atual, ...dadosParciais }
      localStorage.setItem('usuario', JSON.stringify(atualizado))
      return atualizado
    })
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
}
