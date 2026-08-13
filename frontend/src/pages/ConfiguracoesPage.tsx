import { useState } from 'react'
import { TabPersonalizacao } from '../components/TabPersonalizacao'
import { TabPerfil } from '../components/TabPerfil'
import { Usuario } from '../types/cobranca'

interface ConfiguracoesPageProps {
  usuario: Usuario
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

export default function ConfiguracoesPage({ usuario, onAtualizarUsuario }: ConfiguracoesPageProps) {
  const [abaAtiva, setAbaAtiva] = useState<'perfil' | 'personalizacao'>('perfil')

  return (
    // Aqui está a solução: max-w-5xl centraliza e restringe a largura da página inteira!
    <div className="max-w-5xl mx-auto w-full flex flex-col gap-6">
      
      {/* 1. TOPO DA PÁGINA E ABAS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            ⚙️ Configurações e Preferências
          </h2>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
            Gerencie suas informações de perfil e a identidade visual global da organização.
          </p>
        </div>

        {/* Seletor de Abas (Segmented Control) */}
        <div className="flex bg-gray-200/70 dark:bg-slate-800/80 p-1 rounded-2xl gap-1 w-full md:w-auto backdrop-blur-md border border-gray-200/60 dark:border-slate-700/60 shadow-xs shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setAbaAtiva('perfil')}
            className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap ${
              abaAtiva === 'perfil'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            👤 Meu Perfil
          </button>

          <button
            type="button"
            onClick={() => setAbaAtiva('personalizacao')}
            className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap ${
              abaAtiva === 'personalizacao'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            🎨 Personalização
          </button>
        </div>
      </div>

      {/* 2. CONTEÚDO DAS ABAS */}
      <div className="transition-all duration-200">
        {abaAtiva === 'perfil' ? (
          <TabPerfil usuario={usuario} onAtualizarUsuario={onAtualizarUsuario} />
        ) : (
          <TabPersonalizacao />
        )}
      </div>
      
    </div>
  )
}
