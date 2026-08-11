import { useState } from 'react'
import { TabPersonalizacao } from '../components/TabPersonalizacao'
import { Usuario } from '../types/cobranca'

interface ConfiguracoesPageProps {
  usuario: Usuario
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

export default function ConfiguracoesPage({ usuario, onAtualizarUsuario: _onAtualizarUsuario }: ConfiguracoesPageProps) {
  const [abaAtiva, setAbaAtiva] = useState<'perfil' | 'personalizacao'>('perfil')

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full">
      {/* Cabeçalho */}
      <div>
        <h2 className="text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
          ⚙️ Configurações do Sistema
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
          Gerencie suas informações pessoais e a identidade visual da sua organização.
        </p>
      </div>

      {/* Abas de Navegação */}
      <div className="flex bg-gray-100 dark:bg-slate-800 p-1 rounded-2xl border border-gray-200 dark:border-slate-700 w-fit">
        <button
          onClick={() => setAbaAtiva('perfil')}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            abaAtiva === 'perfil'
              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm border border-gray-200 dark:border-slate-600'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
          }`}
        >
          👤 Meu Perfil
        </button>
        <button
          onClick={() => setAbaAtiva('personalizacao')}
          className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            abaAtiva === 'personalizacao'
              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm border border-gray-200 dark:border-slate-600'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
          }`}
        >
          🎨 Personalização da Marca
        </button>
      </div>

      {/* Conteúdo da Aba Ativa */}
      {abaAtiva === 'perfil' ? (
        <div className="bg-white dark:bg-slate-800 p-6 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm space-y-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">Seus Dados Pessoais</h3>
          <p className="text-sm text-gray-500">Gerencie seu nome, e-mail e credenciais de acesso à plataforma.</p>
          {/* Aqui entra o formulário de perfil atual que você já tem na outra página */}
          <div className="p-4 bg-gray-50 dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700">
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">Nome: {usuario.nome || usuario.email}</p>
            <p className="text-xs text-gray-500 mt-1">E-mail: {usuario.email}</p>
            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-bold mt-2 uppercase">Cargo: {usuario.role}</p>
          </div>
        </div>
      ) : (
        <TabPersonalizacao />
      )}
    </div>
  )
}
