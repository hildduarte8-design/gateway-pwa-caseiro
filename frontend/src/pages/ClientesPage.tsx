import { useState } from 'react'
import TabClientes from '../components/TabClientes'
import TabDesativados from '../components/TabDesativados'
import { useToast } from '../contexts/ToastContext'

interface ClientesPageProps {
  token: string
}

export default function ClientesPage({ token }: ClientesPageProps) {
  const { mostrarToast } = useToast()
  const [abaClientes, setAbaClientes] = useState<'ativos' | 'desativados'>('ativos')

  const handleUpdateAnalytics = async () => {
    // Callback reservado para disparar atualizações globais ou de métricas
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Cabeçalho e Seletor de Abas */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            👥 Gestão de Clientes
          </h2>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-0.5">
            Gerencie assinaturas, perfis ativos e contas desativadas.
          </p>
        </div>

        {/* Seletor de Abas (Segmented Control) */}
        <div className="flex bg-gray-200/70 dark:bg-slate-800/80 p-1 rounded-2xl gap-1 w-full md:w-auto backdrop-blur-md border border-gray-200/60 dark:border-slate-700/60 shadow-xs">
          <button
            type="button"
            onClick={() => setAbaClientes('ativos')}
            className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              abaClientes === 'ativos'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Ativos
          </button>
          <button
            type="button"
            onClick={() => setAbaClientes('desativados')}
            className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              abaClientes === 'desativados'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Desativados
          </button>
        </div>
      </div>

      {/* Área de Conteúdo */}
      <div className="transition-all duration-200">
        {abaClientes === 'ativos' ? (
          <TabClientes token={token} onUpdateAnalytics={handleUpdateAnalytics} />
        ) : (
          <TabDesativados
            token={token}
            onMensagem={(msg) => mostrarToast(msg.texto, msg.tipo)}
            onUpdateAnalytics={handleUpdateAnalytics}
          />
        )}
      </div>
    </div>
  )
}
