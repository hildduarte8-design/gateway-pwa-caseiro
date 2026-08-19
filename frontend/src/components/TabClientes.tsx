import { useState, useEffect } from 'react'
import { Users, UserPlus, Download, RefreshCw, Loader2, Search, AlertTriangle, X } from 'lucide-react'
import HistoricoCobrancasModal from './HistoricoCobrancasModal'
import ConviteWhatsAppModal from './ConviteWhatsAppModal'
import EmptyState from './EmptyState'
import { PerfilCliente } from './PerfilCliente'
import FormCriarCliente from './FormCriarCliente'
import ClienteCardMobile from './ClienteCardMobile'
import ClienteTableRowDesktop from './ClienteTableRowDesktop'
import { useClientes, ClienteAdmin } from '../hooks/useClientes'
import { useToast } from '../contexts/ToastContext'
import { cacheService } from '../services/cache'

interface TabClientesProps {
  token: string
  onUpdateAnalytics: () => void
  clienteInicial?: any
}

export default function TabClientes({ token, onUpdateAnalytics, clienteInicial }: TabClientesProps) {
  const { mostrarToast } = useToast()
  const c = useClientes(token, onUpdateAnalytics)

  const [mostrarFormNovaConta, setMostrarFormNovaConta] = useState(false)
  const [clienteVisualizado, setClienteVisualizado] = useState<ClienteAdmin | null>(null)
  const [conviteAberto, setConviteAberto] = useState<{ nome: string; telefone: string; matricula: string; tokenAcesso: string } | null>(null)
  const [historicoCliente, setHistoricoCliente] = useState<{ id: number; nome: string } | null>(null)

  // Abre o perfil se o cliente for passado diretamente pelas props
  useEffect(() => {
    if (clienteInicial) {
      setClienteVisualizado(clienteInicial)
    }
  }, [clienteInicial])

  // Escuta o evento global para abrir a ficha do cliente em tempo real
  useEffect(() => {
    const handleClienteBuscado = (event: CustomEvent) => {
      if (event.detail) {
        setClienteVisualizado(event.detail)
      }
    }

    window.addEventListener('selecionar-cliente-global' as any, handleClienteBuscado)
    return () => window.removeEventListener('selecionar-cliente-global' as any, handleClienteBuscado)
  }, [])

  const handleCriacaoSucesso = async (data: any, formOriginal: any) => {
    mostrarToast('Conta criada com sucesso!', 'sucesso')
    setConviteAberto({
      nome: formOriginal.nome,
      telefone: formOriginal.telefone,
      matricula: data?.data?.cliente?.matricula || '',
      tokenAcesso: data?.data?.tokenAcesso || '',
    })
    setMostrarFormNovaConta(false)
    cacheService.limpar('admin_clientes_lista')
    await c.buscarDadosIniciais(true)
    onUpdateAnalytics()
  }

  const handleReenviarAcesso = async (cliente: ClienteAdmin) => {
    try {
      mostrarToast('Gerando novo link de acesso...', 'info')
      const response = await fetch(`${c.BACKEND_URL}/api/admin/clientes/${cliente.id}/reenviar-acesso`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      })
      if (!response.ok) throw new Error('Erro ao gerar acesso')
      const data = await response.json()
      setConviteAberto({
        nome: cliente.nome,
        telefone: cliente.telefone,
        matricula: cliente.criado_em || '',
        tokenAcesso: data.data.tokenAcesso,
      })
    } catch (err: any) {
      mostrarToast(err.message || 'Erro ao reenviar acesso', 'erro')
    }
  }

  const propCompartilhada = {
    servicos: c.servicos,
    editandoId: c.editandoId,
    formEdicao: c.formEdicao,
    salvando: c.salvando,
    notificandoId: c.notificandoId,
    token,
    onEditChange: c.setFormEdicao,
    onSalvar: c.salvarEdicao,
    onCancelarEdicao: () => c.setEditandoId(null),
    onAbrirPerfil: setClienteVisualizado,
    onAbrirHistorico: (id: number, nome: string) => setHistoricoCliente({ id, nome }),
    onEditar: (cliente: ClienteAdmin) => {
      c.setEditandoId(cliente.id)
      c.setFormEdicao(cliente)
    },
    onRemover: c.removerCliente,
    onReenviarAcesso: handleReenviarAcesso,
    onNotificar: c.enviarAlertaManual,
    onAtualizar: () => c.buscarDadosIniciais(true),
  }

  if (clienteVisualizado) {
    return (
      <PerfilCliente
        cliente={clienteVisualizado}
        onVoltar={() => setClienteVisualizado(null)}
        token={token}
        BACKEND_URL={c.BACKEND_URL}
      />
    )
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" /> Clientes Ativos
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-1">Gerencie assinaturas e cobranças da sua carteira.</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {!mostrarFormNovaConta && (
            <button
              type="button"
              onClick={() => setMostrarFormNovaConta(true)}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Nova Conta</span>
            </button>
          )}
          <button
            type="button"
            onClick={c.handleExportarCSV}
            className="px-3.5 py-2.5 bg-white dark:bg-[#0b0f19] border border-gray-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => c.buscarDadosIniciais(true)}
            disabled={c.carregando}
            className="px-3.5 py-2.5 bg-white dark:bg-[#0b0f19] border border-gray-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold disabled:opacity-50 flex items-center justify-center"
          >
            {c.carregando ? <Loader2 className="w-4 h-4 animate-spin text-indigo-500" /> : <RefreshCw className="w-4 h-4 shrink-0" />}
          </button>
        </div>
      </div>

      {mostrarFormNovaConta && (
        <div className="bg-white dark:bg-[#0b0f19] border border-indigo-200 dark:border-indigo-900 rounded-2xl p-5 sm:p-6">
          <FormCriarCliente token={token} servicos={c.servicos} onCancelar={() => setMostrarFormNovaConta(false)} onSucesso={handleCriacaoSucesso} />
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-[#0b0f19] p-4 border border-gray-200 dark:border-slate-800 rounded-2xl">
        <div className="w-full sm:w-96 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-3 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar cliente, email, telefone..."
            value={c.filtroBusca}
            onChange={(e) => c.setFiltroBusca(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <select
            value={c.ordenacao}
            onChange={(e) => c.setOrdenacao(e.target.value as any)}
            className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-2 text-xs sm:text-sm font-bold"
          >
            <option value="recentes">Mais recentes</option>
            <option value="alfabetica">Ordem Alfabética</option>
          </select>

          <button
            type="button"
            onClick={() => c.setMostrarAtrasados(!c.mostrarAtrasados)}
            className={`px-3.5 py-2 text-xs sm:text-sm font-extrabold rounded-xl border flex items-center gap-1.5 ${
              c.mostrarAtrasados ? 'bg-rose-100 border-rose-200 text-rose-800' : 'bg-gray-50 border-gray-200 text-gray-700 dark:bg-slate-900 dark:border-slate-800'
            }`}
          >
            {c.mostrarAtrasados ? <X className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
            <span>Atrasados</span>
          </button>
        </div>
      </div>

      {/* Lista */}
      <div className="bg-white dark:bg-[#0b0f19] border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        {c.erro ? (
          <div className="p-8 text-center text-xs sm:text-sm font-bold text-rose-500">{c.erro}</div>
        ) : c.clientesPaginados.length === 0 ? (
          <div className="p-12 text-center">
            <EmptyState icone="🔍" titulo={c.carregando ? 'Carregando clientes...' : 'Nenhum cliente encontrado'} subtitulo={c.carregando ? '' : 'Tente ajustar seus filtros.'} />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 md:hidden p-3">
              {c.clientesPaginados.map((cliente) => (
                <ClienteCardMobile key={cliente.id} cliente={cliente} {...propCompartilhada} />
              ))}
            </div>

            <div className="hidden md:block overflow-x-auto min-h-[300px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800">
                    <th className="p-4 text-xs font-extrabold text-gray-500 uppercase">Cliente</th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 uppercase">Contato</th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 uppercase">Assinatura</th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 uppercase text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {c.clientesPaginados.map((cliente) => (
                    <ClienteTableRowDesktop key={cliente.id} cliente={cliente} {...propCompartilhada} />
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Paginação */}
      {c.totalPaginas > 0 && (
        <div className="flex flex-col sm:flex-row justify-between items-center p-4 border border-gray-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-[#0b0f19] gap-4">
          <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">
            Mostrando <span className="font-extrabold text-gray-900 dark:text-white">{c.listaFiltrada.length === 0 ? 0 : c.indexInicio + 1}</span> até{' '}
            <span className="font-extrabold text-gray-900 dark:text-white">{Math.min(c.indexInicio + c.itensPorPagina, c.listaFiltrada.length)}</span> de{' '}
            <span className="font-extrabold text-gray-900 dark:text-white">{c.listaFiltrada.length}</span>
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => c.setPaginaAtual((p) => Math.max(p - 1, 1))}
              disabled={c.paginaAtual === 1}
              className="px-3.5 py-1.5 rounded-xl border border-gray-200 dark:border-slate-800 text-xs font-bold disabled:opacity-50"
            >
              Anterior
            </button>
            <span className="text-xs font-extrabold text-gray-600 dark:text-gray-400 px-2">{c.paginaAtual} / {c.totalPaginas}</span>
            <button
              type="button"
              onClick={() => c.setPaginaAtual((p) => Math.min(p + 1, c.totalPaginas))}
              disabled={c.paginaAtual === c.totalPaginas}
              className="px-3.5 py-1.5 rounded-xl border border-gray-200 dark:border-slate-800 text-xs font-bold disabled:opacity-50"
            >
              Próxima
            </button>
          </div>
        </div>
      )}

      {/* Modais */}
      {historicoCliente && (
        <HistoricoCobrancasModal clienteId={historicoCliente.id} clienteNome={historicoCliente.nome} token={token} onClose={() => setHistoricoCliente(null)} />
      )}
      {conviteAberto && (
        <ConviteWhatsAppModal {...conviteAberto} onClose={() => setConviteAberto(null)} />
      )}
    </div>
  )
}
