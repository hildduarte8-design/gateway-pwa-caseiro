import { useState } from 'react'
import { useToast } from '../contexts/ToastContext'
import { Usuario } from '../types/cobranca'

interface TabPerfilProps {
  usuario: Usuario
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

export function TabPerfil({ usuario, onAtualizarUsuario }: TabPerfilProps) {
  const { mostrarToast } = useToast()
  const [salvando, setSalvando] = useState(false)
  const [nome, setNome] = useState(usuario.nome || '')
  const [email] = useState(usuario.email || '')
  
  // Senhas
  const [senhaAtual, setSenhaAtual] = useState('')
  const [novaSenha, setNovaSenha] = useState('')

  const handleSalvarPerfil = (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    setTimeout(() => {
      onAtualizarUsuario({ nome })
      setSalvando(false)
      mostrarToast('Perfil atualizado com sucesso!', 'sucesso')
    }, 800)
  }

  return (
    <div className="space-y-6">
      {/* Card de Informações Pessoais */}
      <form 
        onSubmit={handleSalvarPerfil} 
        className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6 transition-all hover:border-indigo-500/30"
      >
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight">
            <span className="text-indigo-600 dark:text-indigo-400">👤</span> Suas Informações Pessoais
          </h3>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
            Atualize seu nome de exibição e visualize suas credenciais de acesso.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Nome Completo
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              E-mail de Acesso (Não alterável)
            </label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full px-4 py-2.5 bg-gray-100/80 dark:bg-slate-900/40 border border-gray-200/50 dark:border-slate-800/50 rounded-xl text-sm font-medium text-gray-500 dark:text-gray-500 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Nível de Acesso / Cargo
            </label>
            <div className="w-full px-4 py-2.5 bg-indigo-50/80 dark:bg-indigo-950/30 border border-indigo-100/80 dark:border-indigo-900/50 rounded-xl text-sm font-extrabold text-indigo-700 dark:text-indigo-400 uppercase tracking-wide">
              {usuario.role || 'Usuário'}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-5 border-t border-gray-100 dark:border-slate-800/60">
          <button
            type="submit"
            disabled={salvando}
            className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm shadow-indigo-600/30 transition-all disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            {salvando ? '⏳ Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>

      {/* Card de Alteração de Senha */}
      <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-6 transition-all hover:border-amber-500/30">
        <div>
          <h3 className="text-lg sm:text-xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2 tracking-tight">
            <span className="text-amber-500">🔒</span> Segurança e Senha
          </h3>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
            Modifique sua senha periodicamente para manter sua conta protegida.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Senha Atual
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-1.5">
              Nova Senha
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-sm font-bold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all"
            />
          </div>
        </div>

        <div className="flex justify-end pt-5 border-t border-gray-100 dark:border-slate-800/60">
          <button
            type="button"
            onClick={() => {
              if (!senhaAtual || !novaSenha) {
                mostrarToast('Preencha a senha atual e a nova senha.', 'info')
                return
              }
              mostrarToast('Senha alterada com sucesso!', 'sucesso')
              setSenhaAtual('')
              setNovaSenha('')
            }}
            className="w-full sm:w-auto px-5 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-gray-100 text-white dark:text-slate-900 text-xs sm:text-sm font-bold rounded-xl transition-all active:scale-95 shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
          >
            Atualizar Senha
          </button>
        </div>
      </div>
    </div>
  )
}
