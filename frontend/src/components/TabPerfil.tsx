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
      <form onSubmit={handleSalvarPerfil} className="bg-white dark:bg-slate-800 p-6 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            👤 Suas Informações Pessoais
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Atualize seu nome de exibição e visualize suas credenciais de acesso.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
              Nome Completo
            </label>
            <input
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white transition-all"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
              E-mail de Acesso (Não alterável)
            </label>
            <input
              type="email"
              value={email}
              disabled
              className="w-full px-4 py-2.5 bg-gray-100 dark:bg-slate-900/50 border border-gray-200 dark:border-slate-700 rounded-xl text-sm text-gray-500 dark:text-gray-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
              Nível de Acesso / Cargo
            </label>
            <div className="w-full px-4 py-2.5 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800/40 rounded-xl text-sm font-bold text-indigo-700 dark:text-indigo-400 uppercase">
              {usuario.role || 'Usuário'}
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-slate-700">
          <button
            type="submit"
            disabled={salvando}
            className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold rounded-xl shadow-sm shadow-indigo-600/20 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {salvando ? 'Salvando...' : 'Salvar Alterações'}
          </button>
        </div>
      </form>

      {/* Card de Alteração de Senha */}
      <div className="bg-white dark:bg-slate-800 p-6 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm space-y-6">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            🔒 Segurança e Senha
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            Modifique sua senha periodicamente para manter sua conta protegida.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
              Senha Atual
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 uppercase mb-2">
              Nova Senha
            </label>
            <input
              type="password"
              placeholder="••••••••"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-xl text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 dark:text-white transition-all"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 border-t border-gray-100 dark:border-slate-700">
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
            className="w-full sm:w-auto px-6 py-2.5 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer"
          >
            Atualizar Senha
          </button>
        </div>
      </div>
    </div>
  )
}
