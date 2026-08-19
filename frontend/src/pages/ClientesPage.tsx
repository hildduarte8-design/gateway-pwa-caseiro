import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { Users, UserCheck, UserX } from 'lucide-react'
import TabClientes from '../components/TabClientes'
import TabDesativados from '../components/TabDesativados'
import { useToast } from '../contexts/ToastContext'

interface ClientesPageProps {
  token: string
}

export default function ClientesPage({ token }: ClientesPageProps) {
  const { mostrarToast } = useToast()
  const location = useLocation()
  const [abaClientes, setAbaClientes] = useState<'ativos' | 'desativados'>('ativos')

  // Captura dados e abas enviados via navegação
  useEffect(() => {
    const state = location.state as { cliente?: any; aba?: 'ativos' | 'desativados' } | null
    if (state) {
      if (state.aba) {
        setAbaClientes(state.aba)
      }
      if (state.cliente) {
        const isDesativado = state.cliente.ativo === false || state.cliente.status === 'INATIVO' || state.cliente.desativado
        setAbaClientes(isDesativado ? 'desativados' : 'ativos')
      }
    }
  }, [location.state])

  // Escuta seleção global de cliente
  useEffect(() => {
    const handleClienteBuscado = (event: CustomEvent) => {
      const cliente = event.detail
      if (cliente) {
        const isDesativado = cliente.ativo === false || cliente.status === 'INATIVO' || cliente.desativado
        setAbaClientes(isDesativado ? 'desativados' : 'ativos')
      }
    }

    window.addEventListener('selecionar-cliente-global' as any, handleClienteBuscado)
    return () => window.removeEventListener('selecionar-cliente-global' as any, handleClienteBuscado)
  }, [])

  const handleUpdateAnalytics = async () => {}

  return (
    <div className="flex flex-col gap-6">
      {/* Cabeçalho e Seletor de Abas */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Gestão de Clientes</span>
          </h2>
          <p className="text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400 mt-0.5">
            Gerencie assinaturas, perfis ativos e contas desativadas.
          </p>
        </div>

        {/* Seletor de Abas */}
        <div className="flex bg-white/90 dark:bg-[#0b0f19]/90 p-1 rounded-2xl gap-1 w-full md:w-auto border border-gray-200/60 dark:border-slate-800/80 shadow-xs">
          <button
            type="button"
            onClick={() => setAbaClientes('ativos')}
            className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer active:scale-95 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              abaClientes === 'ativos'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <UserCheck className="w-4 h-4 shrink-0" />
            <span>Ativos</span>
          </button>
          <button
            type="button"
            onClick={() => setAbaClientes('desativados')}
            className={`flex-1 md:flex-none px-5 py-2.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all duration-200 cursor-pointer active:scale-95 flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              abaClientes === 'desativados'
                ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            <UserX className="w-4 h-4 shrink-0" />
            <span>Desativados</span>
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
