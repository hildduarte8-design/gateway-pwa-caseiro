import { useState } from 'react'
import TabClientes from '../components/TabClientes'
import TabDesativados from '../components/TabDesativados'

interface ClientesPageProps {
  token: string
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function ClientesPage({ token }: ClientesPageProps) {
  // Controla qual aba está ativa ('ativos' ou 'desativados')
  const [abaClientes, setAbaClientes] = useState<'ativos' | 'desativados'>('ativos')

  // Função fictícia de analytics caso o componente exija (ou você pode passar a real do AdminPage)
  const handleUpdateAnalytics = async () => {}

  return (
    <div className="space-y-6">
      {/* CABEÇALHO COM AS ABAS INTERNAS */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
        <div>
          <h2 className="text-xl font-bold text-gray-800 dark:text-white">👥 Gestão de Clientes</h2>
          <p className="text-xs text-gray-500 dark:text-gray-400">Gerencie sua base de clientes ativos e contas desativadas.</p>
        </div>

        {/* BOTÕES DE ABAS */}
        <div className="flex bg-gray-100 dark:bg-slate-800 p-1 rounded-xl gap-1">
          <button
            onClick={() => setAbaClientes('ativos')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              abaClientes === 'ativos'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
            }`}
          >
            👥 Clientes Ativos
          </button>
          <button
            onClick={() => setAbaClientes('desativados')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              abaClientes === 'desativados'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900'
            }`}
          >
            🚫 Desativados
          </button>
        </div>
      </div>

      {/* RENDERIZAÇÃO DA ABA SELECIONADA */}
      <div className="transition-all duration-300">
        {abaClientes === 'ativos' ? (
          <TabClientes token={token} onUpdateAnalytics={handleUpdateAnalytics} />
        ) : (
          <TabDesativados token={token} onUpdateAnalytics={handleUpdateAnalytics} />
        )}
      </div>
    </div>
  )
}
