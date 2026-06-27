import { useState } from 'react'
import { Usuario } from './types'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(() => {
    const saved = localStorage.getItem('usuario')
    return saved ? JSON.parse(saved) : null
  })

  const handleLogin = (u: Usuario) => {
    setUsuario(u)
    localStorage.setItem('usuario', JSON.stringify(u))
  }

  const handleLogout = () => {
    setUsuario(null)
    localStorage.removeItem('usuario')
  }

  if (!usuario) {
    return <LoginPage onLogin={handleLogin} />
  }

  return <DashboardPage usuario={usuario} onLogout={handleLogout} />
}
