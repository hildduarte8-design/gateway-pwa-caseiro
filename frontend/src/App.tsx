import React, { useState, useEffect } from 'react'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'

type Pagina = 'login' | 'dashboard'

function App() {
  const [paginaAtual, setPaginaAtual] = useState<Pagina>('login')
  const [usuarioLogado, setUsuarioLogado] = useState<any>(null)

  useEffect(() => {
    const usuarioSalvo = localStorage.getItem('usuarioLogado')
    if (usuarioSalvo) {
      const usuario = JSON.parse(usuarioSalvo)
      setUsuarioLogado(usuario)
      setPaginaAtual('dashboard')
    }
  }, [])

  const handleLogin = (email: string, senha: string) => {
    // Simulação de login (sem backend por enquanto)
    const usuario = {
      id: 1,
      email: email,
      nome: email.split('@')[0],
      role: 'gestor'
    }
    localStorage.setItem('usuarioLogado', JSON.stringify(usuario))
    setUsuarioLogado(usuario)
    setPaginaAtual('dashboard')
  }

  const handleLogout = () => {
    localStorage.removeItem('usuarioLogado')
    setUsuarioLogado(null)
    setPaginaAtual('login')
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      {paginaAtual === 'login' ? (
        <LoginPage onLogin={handleLogin} />
      ) : (
        <DashboardPage usuario={usuarioLogado} onLogout={handleLogout} />
      )}
    </div>
  )
}

export default App
