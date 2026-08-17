import { THEME } from '../config/theme'
import { useState } from 'react'
import { Crown, Loader2, UserCheck } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'

interface AceitarConvitePageProps {
  token: string
  onConcluido: () => void
}

export default function AceitarConvitePage({ token, onConcluido }: AceitarConvitePageProps) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] = useState(false)
  const { mostrarToast } = useToast()

  const handleRegistrar = async (e: React.FormEvent) => {
    e.preventDefault()
    setCarregando(true)

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/registrar-com-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, email, senha }),
      })

      if (response.ok) {
        mostrarToast('Conta criada com sucesso! Faça login.', 'sucesso')
        onConcluido()
      } else {
        const error = await response.json()
        mostrarToast(error.erro || 'Erro ao criar conta', 'erro')
      }
    } catch (err) {
      console.error(err)
      mostrarToast('Erro de conexão com o servidor.', 'erro')
    } finally {
      setCarregando(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50/60 dark:bg-slate-900/60 p-4">
      <div className="max-w-md w-full bg-white/90 dark:bg-[#0b0f19]/90 p-6 sm:p-8 rounded-2xl shadow-xs border border-gray-200/60 dark:border-slate-800/80">
        
        {/* Cabeçalho do Card */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 mx-auto mb-4 border border-indigo-100 dark:border-indigo-900/50">
            <Crown className="w-7 h-7 shrink-0" />
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white uppercase tracking-wider">
            Aceitar Convite
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">
            Defina suas credenciais para acessar o {THEME.appName}
          </p>
        </div>

        {/* Formulário */}
        <form onSubmit={handleRegistrar} className="space-y-4">
          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Seu E-mail
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Digite o e-mail do convite"
              required
              className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Criar Senha
            </label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Digite uma senha segura"
              required
              className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
            />
          </div>

          <button
            type="submit"
            disabled={carregando}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 px-4 rounded-xl transition-all active:scale-95 shadow-sm shadow-indigo-600/30 flex justify-center items-center gap-2 mt-6 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 text-xs sm:text-sm"
          >
            {carregando ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Ativando Conta...</span>
              </>
            ) : (
              <>
                <UserCheck className="w-4 h-4 shrink-0" />
                <span>Ativar Conta</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
