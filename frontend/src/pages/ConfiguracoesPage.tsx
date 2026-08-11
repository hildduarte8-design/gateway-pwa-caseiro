import { useState } from 'react'
import { TabPersonalizacao } from '../components/TabPersonalizacao'
import { TabPerfil } from '../components/TabPerfil'
import { Usuario } from '../types/cobranca'
import Header from '../components/Header'

interface ConfiguracoesPageProps {
  usuario: Usuario
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

export default function ConfiguracoesPage({ usuario, onAtualizarUsuario }: ConfiguracoesPageProps) {
  const [abaAtiva, setAbaAtiva] = useState<'perfil' | 'personalizacao'>('perfil')

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full p-4 sm:p-6 pb-20">
      {/* 👑 Cabeçalho Padrão do Sistema (Idêntico ao de Gestão de Clientes) */}
      <div className="space-y-1">
        <h2 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white flex items-center gap-2">
          ⚙️ Configurações e Preferências
        </h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Gerencie suas informações de perfil e a identidade visual global da organização.
        </p>
      </div>

      {/* Toolbar / Seletor de Abas Estilizado (Padrão Imperial) */}
      <div className="flex bg-gray-100 dark:bg-slate-800 p-1 rounded-xl border border-gray-200 dark:border-slate-700 w-full sm:w-fit overflow-x-auto">
        <button
          onClick={() => setAbaAtiva('perfil')}
          className={`flex-1 sm:flex-none px-5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            abaAtiva === 'perfil'
              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm border border-gray-200 dark:border-slate-600'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 border border-transparent'
          }`}
        >
          👤 Meu Perfil
        </button>
        <button
          onClick={() => setAbaAtiva('personalizacao')}
          className={`flex-1 sm:flex-none px-5 py-2 rounded-lg text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            abaAtiva === 'personalizacao'
              ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm border border-gray-200 dark:border-slate-600'
              : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 border border-transparent'
          }`}
        >
          🎨 Personalização da Marca
        </button>
      </div>

      {/* Renderização Condicional da Aba Ativa */}
      {abaAtiva === 'perfil' ? (
        <TabPerfil usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} />
      ) : (
        <TabPersonalizacao />
      )}
    </div>
  )
}
