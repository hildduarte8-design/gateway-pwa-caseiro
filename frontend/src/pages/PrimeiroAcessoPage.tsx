import { useState } from 'react'
import { Usuario, AuthResponse } from '../types/cobranca'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

interface PrimeiroAcessoPageProps {
  token: string
  onLogin: (usuario: Usuario, token: string) => void
}

export default function PrimeiroAcessoPage({ token, onLogin }: PrimeiroAcessoPageProps) {
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [aceiteTermos, setAceiteTermos] = useState(false)
  const [erro, setErro] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErro('')

    if (novaSenha.length < 8) {
      setErro('A senha precisa ter no mínimo 8 caracteres.')
      return
    }

    if (novaSenha !== confirmarSenha) {
      setErro('As senhas não coincidem.')
      return
    }

    if (!aceiteTermos) {
      setErro('Você deve aceitar os Termos de Uso e a Política de Privacidade para continuar.')
      return
    }

    setLoading(true)

    try {
      const response = await fetch(`${API_URL}/api/auth/definir-senha-inicial`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, novaSenha, aceiteTermos }),
      })

      const data: AuthResponse & { message: string } = await response.json()

      if (!response.ok) {
        setErro(data.message || 'Não foi possível definir a senha.')
        setLoading(false)
        return
      }

      onLogin(data.usuario, data.token)
      setLoading(false)
    } catch {
      setErro('Erro de conexão. Tente novamente.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-lg shadow-2xl p-8">
          <div className="text-center mb-6">
            <div className="text-5xl mb-4">👑</div>
            <h1 className="text-2xl font-bold text-gray-800">Bem-vindo(a)!</h1>
            <p className="text-gray-600 mt-2 text-sm">
              Antes de continuar, crie a sua senha de acesso.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Nova senha</label>
              <input
                type="password"
                value={novaSenha}
                onChange={(e) => setNovaSenha(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                placeholder="Mínimo 8 caracteres"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Confirmar senha</label>
              <input
                type="password"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                placeholder="Repita a senha"
              />
            </div>

            {/* Checkbox de Consentimento LGPD com links externos */}
            <div className="flex items-start gap-2 pt-1">
              <input
                type="checkbox"
                id="aceiteTermos"
                checked={aceiteTermos}
                onChange={(e) => setAceiteTermos(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
              />
              <label htmlFor="aceiteTermos" className="text-xs text-gray-600 leading-relaxed">
                Li e concordo com os{' '}
                <a
                  href="/termos"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 font-medium underline hover:text-indigo-800"
                >
                  Termos de Uso
                </a>{' '}
                e a{' '}
                <a
                  href="/privacidade"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-indigo-600 font-medium underline hover:text-indigo-800"
                >
                  Política de Privacidade
                </a>{' '}
                em conformidade com a LGPD.
              </label>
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
              {loading ? 'Salvando...' : 'Definir senha e entrar'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
