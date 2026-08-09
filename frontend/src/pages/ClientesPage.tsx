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

  const handleUpdateAnalytics = async () => {}

  return (
    // Removi o 'space-y-6' que criava um espaçamento rígido demais e deixei o container transparente.
    // Agora ele não impõe cor de fundo, apenas organiza o layout.
    <div className="flex flex-col gap-6">
      
      {/* CABEÇALHO E ABAS: Fundo limpo, sem moldura de card */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight">👥 Gestão de Clientes</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">Gerencie assinaturas e contas.</p>
        </div>

        {/* SELETOR DE ABAS (Estilo Segmented Control Premium) */}
        <div className="flex bg-gray-200/60 dark:bg-slate-800 p-1 rounded-xl gap-1 w-full md:w-auto">
          <button
            onClick={() => setAbaClientes('ativos')}
            className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${
              abaClientes === 'ativos'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
            }`}
          >
            Ativos
          </button>
          <button
            onClick={() => setAbaClientes('desativados')}
            className={`flex-1 md:flex-none px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${
              abaClientes === 'desativados'
                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'
            }`}
          >
            Desativados
          </button>
        </div>
      </div>

      {/* ÁREA DE CONTEÚDO: Transparente, sem card extra envolvendo as abas */}
      <div className="transition-all duration-300">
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
