import { useState } from 'react'
import { Usuario } from '../types'

interface LoginPageProps {
  onLogin: (usuario: Usuario) => void
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErro('')

    try {
      // Demo: aceitar qualquer email/senha
      if (email && senha) {
        const usuario: Usuario = {
          id: 1,
          nome: email.split('@')[0],
          email: email,
         role: 'cliente',
        }
        onLogin(usuario)
      } else {
        setErro('Email e senha são obrigatórios')
      }
    } catch (err) {
      setErro('Erro ao fazer login')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-2xl p-8">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="text-5xl mb-4">👑</div>
            <h1 className="text-3xl font-bold text-gray-800">Gateway Imperial</h1>
            <p className="text-gray-600 mt-2">Sistema de Cobranças</p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                placeholder="seu@email.com"
                required
              />
            </div>

            {/* Senha */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Senha
              </label>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                placeholder="••••••••"
                required
              />
            </div>

            {/* Erro */}
            {erro && (
              <div className="bg-red-100 border-2 border-red-300 text-red-800 px-4 py-2 rounded-lg text-sm">
                {erro}
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition disabled:opacity-50"
            >
              {loading ? '⏳ Entrando...' : '🔐 Entrar'}
            </button>
          </form>

          {/* Demo Info */}
          <div className="mt-6 p-4 bg-blue-50 border-2 border-blue-300 rounded-lg">
            <p className="text-xs text-blue-800 font-semibold mb-2">Demo:</p>
            <p className="text-xs text-blue-700">
              Use qualquer email e senha para testar. (Exemplo: teste@email.com / 123456)
            </p>
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-gray-500 mt-6">
            © 2024 Gateway Imperial - Pastel e Batata Imperial
          </p>
        </div>
      </div>
    </div>
  )
}
