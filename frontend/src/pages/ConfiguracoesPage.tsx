import { useState } from 'react'
import { TabPersonalizacao } from '../components/TabPersonalizacao'
import { TabPerfil } from '../components/TabPerfil'
import { Usuario } from '../types/cobranca'
import { useNavigate } from 'react-router-dom'

interface ConfiguracoesPageProps {
  usuario: Usuario
  onAtualizarUsuario: (dados: Partial<Usuario>) => void
}

export default function ConfiguracoesPage({ usuario, onAtualizarUsuario }: ConfiguracoesPageProps) {
  const [abaAtiva, setAbaAtiva] = useState<'perfil' | 'personalizacao'>('perfil')
  const navigate = useNavigate()

  return (
    <div className="space-y-6 max-w-5xl mx-auto w-full p-4 sm:p-6 pb-20">
      {/* 👑 Header Superior da Página */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-4 sm:p-6 border border-gray-100 dark:border-slate-700 rounded-2xl shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-gray-100 dark:bg-slate-700 hover:bg-gray-200 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
            title="Voltar"
          >
            ←
          </button>
          <div>
            <h2 className="text-xl font-black text-gray-900 dark:text-white flex items-center gap-2">
              ⚙️ Configurações e Preferências
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              Gerencie suas informações de perfil e a identidade visual global da organização.
            </p>
          </div>
        </div>
      </div>

      {/* Toolbar / Seletor de Abas Estilizado */}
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
