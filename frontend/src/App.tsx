import { useState } from 'react'
import { Usuario } from './types'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(null)

  const handleLogin = (u: Usuario) => {
    setUsuario(u)
    localStorage.setItem('usuario', JSON.stringify(u))
  }

  const handleLogout = () => {
    setUsuario(null)
    localStorage.removeItem('usuario')
  }

  // Verificar se há usuário armazenado
  if (!usuario) {
    const saved = localStorage.getItem('usuario')
    if (saved) {
      setUsuario(JSON.parse(saved))
      return <DashboardPage usuario={JSON.parse(saved)} onLogout={handleLogout} />
    }
    return <LoginPage onLogin={handleLogin} />
  }

  return <DashboardPage usuario={usuario} onLogout={handleLogout} />
}
