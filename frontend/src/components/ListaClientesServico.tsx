import React, { useState, useEffect } from 'react'
import {
  Users,
  X,
  Loader2,
  AlertCircle,
  Eye,
} from 'lucide-react'
import { PerfilCliente } from './PerfilCliente'

interface ClienteVinculado {
  id: number
  nome: string
  telefone: string
  dia_vencimento: number
}

interface ListaClientesServicoProps {
  servicoId: number
  servicoNome: string
  token: string
  BACKEND_URL: string
  onClose: () => void
}

export const ListaClientesServico: React.FC<ListaClientesServicoProps> = ({ 
  servicoId, 
  servicoNome,
  token, 
  BACKEND_URL, 
  onClose 
}) => {
  const [clientes, setClientes] = useState<ClienteVinculado[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  
  // Estados para a mágica de abrir o Perfil do Cliente
  const [clienteSelecionado, setClienteSelecionado] = useState<any | null>(null)
  const [loadingId, setLoadingId] = useState<number | null>(null)

  useEffect(() => {
    const buscarClientes = async () => {
      setCarregando(true)
      try {
        const response = await fetch(`${BACKEND_URL}/api/servicos/${servicoId}/clientes`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (!response.ok) throw new Error('Falha ao buscar clientes')
        const data = await response.json()
        setClientes(data.data || [])
      } catch (err: any) {
        setErro('Erro ao carregar clientes deste serviço.')
      } finally {
        setCarregando(false)
      }
    }
    buscarClientes()
  }, [servicoId, token, BACKEND_URL])

  // Função para buscar os dados completos do cliente e abrir o perfil
  const abrirPerfilCliente = async (clienteId: number) => {
    setLoadingId(clienteId)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      const data = await response.json()
      
      const clienteCompleto = data.data?.find((c: any) => c.id === clienteId)
      
      if (clienteCompleto) {
        setClienteSelecionado(clienteCompleto)
      } else {
        alert('Cliente não encontrado na base de dados geral.')
      }
    } catch (err) {
      alert('Erro ao tentar buscar os dados completos do cliente.')
    } finally {
      setLoadingId(null)
    }
  }

  return (
    <div className="w-full bg-white dark:bg-slate-800 rounded-xl border border-indigo-100 dark:border-indigo-900/50 shadow-sm overflow-hidden flex flex-col transition-all">
      
      {/* Header Minimalista da Gaveta */}
      <div className="flex justify-between items-center bg-indigo-50/50 dark:bg-indigo-900/20 px-4 py-3 border-b border-indigo-100 dark:border-indigo-900/50">
        <div className="flex items-center gap-3">
          <span className="text-indigo-700 dark:text-indigo-400 font-bold flex items-center gap-2 text-xs sm:text-sm">
            <Users className="w-4 h-4 shrink-0" />
            <span>Assinantes do pacote:</span>
            <span className="font-extrabold">{servicoNome}</span>
          </span>
          {!carregando && !erro && (
            <span className="bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
              Total: {clientes.length}
            </span>
          )}
        </div>
        <button 
          type="button"
          onClick={onClose}
          className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors bg-white dark:bg-slate-800 rounded-md p-1 border border-gray-200 dark:border-slate-700 shadow-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          title="Fechar gaveta"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Corpo com a Sub-Tabela */}
      <div className="p-0 overflow-x-auto">
        {carregando ? (
          <div className="text-center py-6 text-indigo-600 dark:text-indigo-400 font-medium text-xs sm:text-sm flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            <span>Carregando carteira de clientes...</span>
          </div>
        ) : erro ? (
          <div className="text-center py-6 text-red-500 font-medium text-xs sm:text-sm flex items-center justify-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{erro}</span>
          </div>
        ) : clientes.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 italic">Nenhum cliente ativo utilizando este serviço no momento.</p>
          </div>
        ) : (
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-slate-900/30 border-b border-gray-100 dark:border-slate-700/50">
                <th className="px-4 py-2 font-semibold text-gray-500 dark:text-gray-400">Cliente</th>
                <th className="px-4 py-2 font-semibold text-gray-500 dark:text-gray-400">Contato</th>
                <th className="px-4 py-2 font-semibold text-gray-500 dark:text-gray-400">Vencimento</th>
                <th className="px-4 py-2 font-semibold text-gray-500 dark:text-gray-400 text-right">Ação</th>
              </tr>
            </thead>
            <tbody>
              {clientes.map((cli) => (
                <tr key={cli.id} className="border-b border-gray-50 dark:border-slate-700/30 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors">
                  <td className="px-4 py-3">
                    <span className="font-bold text-gray-800 dark:text-white block">{cli.nome}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">ID: #{cli.id}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">
                    {cli.telefone || '—'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs font-bold bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-2.5 py-1 rounded-md border border-indigo-100 dark:border-indigo-800/50">
                      Dia {cli.dia_vencimento || '—'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button 
                      type="button"
                      onClick={() => abrirPerfilCliente(cli.id)}
                      disabled={loadingId === cli.id}
                      className="px-3 py-1.5 text-xs font-bold bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-700/50 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/40 transition-colors shadow-sm disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 ml-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                      title="Ir para o perfil do cliente"
                    >
                      {loadingId === cli.id ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          <span>Aguarde...</span>
                        </>
                      ) : (
                        <>
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>Visualizar</span>
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* OVERLAY DE TELA CHEIA: Renderiza o PerfilCliente oficial */}
      {clienteSelecionado && (
        <div className="fixed inset-0 z-[9999] bg-gray-50 dark:bg-slate-900 overflow-y-auto">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 min-h-screen relative">
            <PerfilCliente
              cliente={clienteSelecionado}
              onVoltar={() => setClienteSelecionado(null)}
              token={token}
              BACKEND_URL={BACKEND_URL}
            />
          </div>
        </div>
      )}
    </div>
  )
}
