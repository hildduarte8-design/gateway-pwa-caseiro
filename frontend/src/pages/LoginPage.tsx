import { THEME } from '../config/theme';
import { useState } from 'react'
import { Usuario, AuthResponse } from '../types/cobranca'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

interface LoginPageProps {
  onLogin: (usuario: Usuario, token: string) => void
}

export default function LoginPage({ onLogin }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [loading, setLoading] = useState(false)
  const [erro, setErro] = useState('')

  // 👉 Estado da recuperação de senha
  const [mostrarRecuperacao, setMostrarRecuperacao] = useState(false)
  const [emailRecuperacao, setEmailRecuperacao] = useState('')
  const [enviandoRecuperacao, setEnviandoRecuperacao] = useState(false)
  const [mensagemRecuperacao, setMensagemRecuperacao] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setErro('')
    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha }),
      })
      const data: AuthResponse & { message: string } = await response.json()
      if (!response.ok) {
        setErro(data.message || 'Email ou senha inválidos.')
        return
      }
      onLogin(data.usuario, data.token)
    } catch (err) {
      setErro('Erro de conexão. Tente novamente.')
    } finally {
      setLoading(false)
    }
  }

  const handleRecuperarSenha = async (e: React.FormEvent) => {
    e.preventDefault()
    setEnviandoRecuperacao(true)
    setMensagemRecuperacao('')
    try {
      const response = await fetch(`${API_URL}/api/auth/esqueci-senha`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailRecuperacao }),
      })
      const data = await response.json()
      setMensagemRecuperacao(data.message || 'Se este email estiver cadastrado, você receberá um link em instantes.')
    } catch (err) {
      setMensagemRecuperacao('Erro de conexão. Tente novamente.')
    } finally {
      setEnviandoRecuperacao(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-2xl p-8">
          {/* Logo */}
          <div className="text-center mb-8">
            <div className="text-5xl mb-4">👑</div>
            <h1 className="text-3xl font-bold text-gray-800">{THEME.appName}</h1>
            <p className="text-gray-600 mt-2">Sistema de Cobranças</p>
          </div>

          {mostrarRecuperacao ? (
            // ---------- FORMULÁRIO DE RECUPERAÇÃO ----------
            <div>
              <h2 className="text-lg font-bold text-gray-800 mb-2">Recuperar Senha</h2>
              <p className="text-sm text-gray-500 mb-4">
                Digite seu email de login e enviaremos um link para você criar uma nova senha.
              </p>

              {mensagemRecuperacao ? (
                <div className="space-y-4">
                  <div className="bg-blue-100 border-2 border-blue-300 text-blue-800 px-4 py-3 rounded-lg text-sm">
                    {mensagemRecuperacao}
                  </div>
                  <button
                    onClick={() => {
                      setMostrarRecuperacao(false)
                      setMensagemRecuperacao('')
                      setEmailRecuperacao('')
                    }}
                    className="w-full bg-gray-100 text-gray-700 font-semibold py-2 rounded-lg hover:bg-gray-200 transition"
                  >
                    Voltar ao Login
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRecuperarSenha} className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
                    <input
                      type="email"
                      value={emailRecuperacao}
                      onChange={(e) => setEmailRecuperacao(e.target.value)}
                      className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                      placeholder="seu@email.com"
                      required
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={enviandoRecuperacao}
                    className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition disabled:opacity-50"
                  >
                    {enviandoRecuperacao ? '⏳ Enviando...' : 'Enviar Link de Recuperação'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMostrarRecuperacao(false)}
                    className="w-full text-sm text-gray-500 hover:text-gray-700 transition"
                  >
                    ← Voltar ao login
                  </button>
                </form>
              )}
            </div>
          ) : (
            // ---------- FORMULÁRIO DE LOGIN ----------
            <form onSubmit={handleSubmit} className="space-y-4">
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
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold text-gray-700">
                    Senha
                  </label>
                  <button
                    type="button"
                    onClick={() => setMostrarRecuperacao(true)}
                    className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition"
                  >
                    Esqueci minha senha
                  </button>
                </div>
                <input
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                  placeholder="••••••••"
                  required
                />
              </div>
              {erro && (
                <div className="bg-red-100 border-2 border-red-300 text-red-800 px-4 py-2 rounded-lg text-sm">
                  {erro}
                </div>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-semibold py-2 rounded-lg hover:shadow-lg transition disabled:opacity-50"
              >
                {loading ? '⏳ Entrando...' : '🔐 Entrar'}
              </button>
            </form>
          )}

          {/* ---------- RODAPÉ INFORMATIVO LGPD ---------- */}
          <div className="mt-8 text-center text-xs text-gray-500 space-y-2">
            <p>
              Ao entrar, você concorda com nossa{' '}
              <a href="/privacidade" className="text-indigo-600 hover:underline">
                Política de Privacidade
              </a>.
              <br />
              Usamos apenas cookies essenciais para autenticação.
            </p>
            <p>
              © 2026 {THEME.appName}
            </p>
          </div>
          
        </div>
      </div>
    </div>
  )
}
