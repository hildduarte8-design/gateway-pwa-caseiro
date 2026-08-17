import { useState } from 'react'
import { Settings, User, Palette } from 'lucide-react'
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
    // ✅ FIX: wrapper de padding/max-width que faltava — é isso que dá o
    // "respiro" nas laterais igual ao TabFinanceiro/AdminPage. Sem isso,
    // o conteúdo cola direto nas bordas do <main> do AppLayout (que não
    // tem padding próprio, só pt-16 md:pl-20).
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      {/* 1. TOPO DA PÁGINA (Alinhamento idêntico ao TabFinanceiro) */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <Settings className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Configurações e Preferências</span>
          </h2>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-1">
            Gerencie suas informações de perfil e a identidade visual global da organização.
          </p>
        </div>

        {/* Seletor de Abas (Blur removido para máxima performance) */}
        <div className="flex bg-gray-200/90 dark:bg-slate-800/90 p-1 rounded-2xl gap-1 w-full sm:w-auto border border-gray-200/60 dark:border-slate-700/60 shadow-xs shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setAbaAtiva('perfil')}
            className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap flex items-center justify-center gap-2 ${
              abaAtiva === 'perfil'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <User className="w-4 h-4 shrink-0" />
            <span>Meu Perfil</span>
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva('personalizacao')}
            className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 whitespace-nowrap flex items-center justify-center gap-2 ${
              abaAtiva === 'personalizacao'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <Palette className="w-4 h-4 shrink-0" />
            <span>Personalização da Marca</span>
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
