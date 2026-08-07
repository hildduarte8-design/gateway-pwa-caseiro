import { useState, useEffect, useMemo } from 'react'
import { formatarTelefone, limparFormato, converterValorParaBackend } from '../utils/formatters'
import MenuAcoesCliente from './MenuAcoesCliente'
import HistoricoCobrancasModal from './HistoricoCobrancasModal'
import ConviteWhatsAppModal from './ConviteWhatsAppModal'
import EmptyState from './EmptyState'
import { PerfilCliente } from './PerfilCliente'
import { useToast } from '../contexts/ToastContext'
import FormCriarCliente from './FormCriarCliente'

interface ClienteAdmin {
  id: number
  nome: string
  telefone: string
  servicoContratado: string | null
  diaVencimento: number | null
  subscription: string
  email: string | null
  usuarioId: number | null
  statusCliente?: string | null
  asaasCustomerId?: string | null
  cpfCnpj?: string | null
  valorMensalidade?: number | string | null
  temCobrancaAtrasada?: boolean
  servico_id?: number | null
  criado_em?: string
  deletadoEm?: string | null
}

interface Servico {
  id: number
  nome: string
  preco: string | number
  descricao?: string
}

interface TabClientesProps {
  token: string
  onUpdateAnalytics: () => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

// ============================================================
// ⚡ CACHE GLOBAL
// ============================================================
let cacheClientesGlobal: ClienteAdmin[] | null = null
let cacheServicosGlobal: Servico[] | null = null

function traduzirErro(mensagemOriginal: string): string {
  const msg = mensagemOriginal.toLowerCase()
  if (msg.includes('duplicate key') && msg.includes('email')) return 'Já existe uma conta cadastrada com este E-mail.'
  if (msg.includes('duplicate key') && (msg.includes('cpf') || msg.includes('cnpj'))) return 'Já existe uma conta cadastrada com este CPF/CNPJ.'
  return mensagemOriginal
}

export default function TabClientes({ token, onUpdateAnalytics }: TabClientesProps) {
  const { mostrarToast } = useToast()

  const [clientes, setClientes] = useState<ClienteAdmin[]>(cacheClientesGlobal || [])
  const [servicos, setServicos] = useState<Servico[]>(cacheServicosGlobal || [])
  const [carregando, setCarregando] = useState<boolean>(!cacheClientesGlobal)
  const [erro, setErro] = useState('')
  
  // Estados da Paginação e Filtros
  const [filtroBusca, setFiltroBusca] = useState('')
  const [ordenacao, setOrdenacao] = useState<'recentes' | 'alfabetica'>('recentes')
  const [mostrarAtrasados, setMostrarAtrasados] = useState(false)
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10) // Padrão agora é 10!

  const [mostrarFormNovaConta, setMostrarFormNovaConta] = useState(false)
  const [clienteVisualizado, setClienteVisualizado] = useState<ClienteAdmin | null>(null)

  const [conviteAberto, setConviteAberto] = useState<{ nome: string; telefone: string; matricula: string; tokenAcesso: string } | null>(null)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [formEdicao, setFormEdicao] = useState<Partial<ClienteAdmin>>({})
  const [salvando, setSalvando] = useState(false)
  const [notificandoId, setNotificandoId] = useState<number | null>(null)
  const [historicoCliente, setHistoricoCliente] = useState<{ id: number; nome: string } | null>(null)

  const buscarDadosIniciais = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao && cacheClientesGlobal && cacheServicosGlobal) {
      setClientes(cacheClientesGlobal)
      setServicos(cacheServicosGlobal)
      setCarregando(false)
      return
    }

    setCarregando(true)
    setErro('')
    try {
      const resClientes = await fetch(`${BACKEND_URL}/api/admin/clientes`, { headers: { Authorization: `Bearer ${token}` } })
      if (!resClientes.ok) throw new Error('Falha ao carregar clientes')
      const dataClientes = await resClientes.json()
      
      cacheClientesGlobal = dataClientes.data || []
      setClientes(cacheClientesGlobal!)

      const resServicos = await fetch(`${BACKEND_URL}/api/servicos`, { headers: { Authorization: `Bearer ${token}` } })
      if (!resServicos.ok) throw new Error('Falha ao carregar serviços')
      const dataServicos = await resServicos.json()
      
      cacheServicosGlobal = dataServicos.data || []
      setServicos(cacheServicosGlobal!)

    } catch (err) {
      setErro('Não foi possível carregar os dados. Verifique a conexão.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    buscarDadosIniciais()
  }, [])

  const handleCriacaoSucesso = async (data: any, formOriginal: any) => {
    if (data?.data?.asaas?.erro) {
      mostrarToast(`Cliente "${formOriginal.nome}" criado, mas a assinatura falhou: ${data.data.asaas.erro}`, 'erro')
    } else if (data?.data?.asaas) {
      mostrarToast(`Conta criada com assinatura recorrente no Asaas!`, 'sucesso')
    } else {
      mostrarToast(`Conta criada com sucesso!`, 'sucesso')
    }

    setConviteAberto({
      nome: formOriginal.nome,
      telefone: formOriginal.telefone,
      matricula: data?.data?.cliente?.matricula || '',
      tokenAcesso: data?.data?.tokenAcesso || '',
    })
    
    setMostrarFormNovaConta(false)
    cacheClientesGlobal = null 
    await buscarDadosIniciais(true)
    onUpdateAnalytics()
  }

  const salvarEdicao = async (clienteId: number) => {
    setSalvando(true)
    try {
      const payload = {
        ...formEdicao,
        cpfCnpj: formEdicao.cpfCnpj ? limparFormato(formEdicao.cpfCnpj) : undefined,
        telefone: formEdicao.telefone ? limparFormato(formEdicao.telefone) : undefined,
        valorMensalidade: formEdicao.valorMensalidade ? converterValorParaBackend(String(formEdicao.valorMensalidade)) : undefined,
        servico_id: formEdicao.servico_id ? Number(formEdicao.servico_id) : null,
      }
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.message || 'Erro ao salvar')
      }
      
      mostrarToast('Cliente atualizado com sucesso!', 'sucesso')
      setEditandoId(null)
      cacheClientesGlobal = null
      await buscarDadosIniciais(true)
      onUpdateAnalytics()
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao salvar alterações.'), 'erro')
    } finally {
      setSalvando(false)
    }
  }

  const removerCliente = async (clienteId: number, nome: string) => {
    if (!window.confirm(`Tem certeza que deseja remover "${nome}"?`)) return
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error(await response.text() || 'Erro ao remover')
      mostrarToast(`Cliente "${nome}" removido.`, 'sucesso')
      cacheClientesGlobal = null
      await buscarDadosIniciais(true)
      onUpdateAnalytics()
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao remover cliente.'), 'erro')
    }
  }

  const handleReenviarAcesso = async (clienteId: number) => {
    try {
      const clienteAlvo = clientes.find(c => c.id === clienteId)
      if (!clienteAlvo) return mostrarToast('Cliente não encontrado na lista.', 'erro')
      mostrarToast('Gerando novo link de acesso...', 'info')

      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}/reenviar-acesso`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      })
      if (!response.ok) throw new Error('Erro ao gerar novo acesso')
      const data = await response.json()
      setConviteAberto({ nome: clienteAlvo.nome, telefone: clienteAlvo.telefone, matricula: clienteAlvo.criado_em || '', tokenAcesso: data.data.tokenAcesso })
      mostrarToast('Link gerado! O modal de envio foi aberto.', 'sucesso')
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message), 'erro')
    }
  }

  const enviarAlertaManual = async (clienteId: number, nome: string) => {
    setNotificandoId(clienteId)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/notificar/${clienteId}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
      if (!response.ok) throw new Error(await response.text() || 'Erro ao notificar')
      mostrarToast(`Alerta enviado para ${nome}.`, 'sucesso')
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao enviar alerta.'), 'erro')
    } finally {
      setNotificandoId(null)
    }
  }

  const handleExportarCSV = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/exportar-clientes`, { headers: { Authorization: `Bearer ${token}` } })
      if (!response.ok) throw new Error('Erro ao exportar')
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'clientes-gateway.csv'
      document.body.appendChild(a)
      a.click()
      a.remove()
      mostrarToast('Relatório baixado com sucesso!', 'sucesso')
    } catch (err) {
      mostrarToast('Erro ao baixar relatório CSV.', 'erro')
    }
  }

  // ============================================================
  // 🔍 LÓGICA DE FILTRO E PAGINAÇÃO MEMOIZADA
  // ============================================================
  const listaFiltrada = useMemo(() => {
    let filtrada = clientes.filter((c) => 
      c.nome.toLowerCase().includes(filtroBusca.toLowerCase()) || 
      (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) || 
      c.telefone.includes(filtroBusca)
    )
    if (mostrarAtrasados) filtrada = filtrada.filter(c => c.temCobrancaAtrasada)
    filtrada.sort((a, b) => ordenacao === 'alfabetica' ? a.nome.localeCompare(b.nome) : b.id - a.id)
    return filtrada
  }, [clientes, filtroBusca, mostrarAtrasados, ordenacao])

  const totalPaginas = Math.ceil(listaFiltrada.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const clientesPaginados = listaFiltrada.slice(indexInicio, indexInicio + itensPorPagina)

  useEffect(() => { setPaginaAtual(1) }, [filtroBusca, mostrarAtrasados, ordenacao, itensPorPagina])

  return (
    <div className="space-y-6">
      {clienteVisualizado ? (
        <PerfilCliente cliente={clienteVisualizado} onVoltar={() => setClienteVisualizado(null)} token={token} BACKEND_URL={BACKEND_URL} />
      ) : (
        <>
          {/* Cabeçalho */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                👥 Clientes Ativos
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Gerencie assinaturas, perfis e cobranças da sua carteira.
              </p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={handleExportarCSV} className="px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors shadow-sm">
                📥 Exportar CSV
              </button>
              <button onClick={() => buscarDadosIniciais(true)} disabled={carregando} className="px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm disabled:opacity-50">
                {carregando ? '⏳...' : '🔄 Atualizar'}
              </button>
              {!mostrarFormNovaConta && (
                <button onClick={() => setMostrarFormNovaConta(true)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm shadow-indigo-600/20">
                  ➕ Nova Conta
                </button>
              )}
            </div>
          </div>

          {mostrarFormNovaConta && (
            <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl p-6 shadow-sm">
              <FormCriarCliente token={token} servicos={servicos} onCancelar={() => setMostrarFormNovaConta(false)} onSucesso={handleCriacaoSucesso} />
            </div>
          )}

          {/* Barra de Ferramentas (Toolbar) */}
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 bg-white dark:bg-slate-800 p-4 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm">
            <div className="w-full xl:w-96 relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <span className="text-gray-400">🔍</span>
              </div>
              <input
                type="text"
                placeholder="Buscar cliente, email ou telefone..."
                value={filtroBusca}
                onChange={(e) => setFiltroBusca(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
              <select value={ordenacao} onChange={(e) => setOrdenacao(e.target.value as 'recentes' | 'alfabetica')} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg p-2 text-sm text-gray-700 dark:text-gray-300 focus:ring-indigo-500 outline-none cursor-pointer">
                <option value="recentes">🕒 Mais recentes</option>
                <option value="alfabetica">🔤 Ordem Alfabética</option>
              </select>
              
              <button onClick={() => setMostrarAtrasados(!mostrarAtrasados)} className={`px-3 py-2 text-sm font-semibold rounded-lg border transition-colors ${ mostrarAtrasados ? 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/30 dark:border-red-800/50 dark:text-red-400' : 'bg-gray-50 border-gray-200 text-gray-700 dark:bg-slate-900 dark:border-slate-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'}`}>
                {mostrarAtrasados ? '❌ Limpar Atrasos' : '⚠️ Atrasados'}
              </button>

              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 border-l border-gray-200 dark:border-slate-700 pl-3">
                <span>Mostrar:</span>
                <select value={itensPorPagina} onChange={(e) => setItensPorPagina(Number(e.target.value))} className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg p-1.5 focus:ring-indigo-500 outline-none cursor-pointer">
                  <option value={10}>10</option>
                  <option value={30}>30</option>
                  <option value={50}>50</option>
                </select>
              </div>
            </div>
          </div>

          {/* Tabela Padrão Ouro */}
          <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm relative z-0 overflow-visible">
            <div className="overflow-x-auto min-h-[300px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-700">
                    <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Cliente</th>
                    <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Contato</th>
                    <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Assinatura</th>
                    <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {erro ? (
                    <tr><td colSpan={4} className="p-8 text-center text-red-500">{erro}</td></tr>
                  ) : clientesPaginados.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-8">
                        <EmptyState icone="🔍" titulo={carregando ? "Carregando clientes..." : "Nenhum cliente encontrado"} subtitulo={carregando ? "" : "Tente ajustar seus filtros ou cadastre um novo."} />
                      </td>
                    </tr>
                  ) : (
                    clientesPaginados.map((cliente) => (
                      <tr key={cliente.id} className="border-b border-gray-200 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors group">
                        
                        {/* Se estiver editando, expande a linha inteira */}
                        {editandoId === cliente.id ? (
                          <td colSpan={4} className="p-4 bg-indigo-50/50 dark:bg-indigo-900/10">
                            <div className="flex flex-col sm:flex-row gap-3">
                              <input value={formEdicao.nome || ''} onChange={(e) => setFormEdicao({ ...formEdicao, nome: e.target.value })} placeholder="Nome do Cliente" className="flex-1 px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-sm dark:bg-slate-800 dark:text-white" />
                              <input value={formEdicao.telefone || ''} onChange={(e) => setFormEdicao({ ...formEdicao, telefone: formatarTelefone(e.target.value) })} placeholder="(11) 99999-9999" className="w-40 px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-sm dark:bg-slate-800 dark:text-white" />
                              <select value={formEdicao.servico_id || ''} onChange={(e) => setFormEdicao({ ...formEdicao, servico_id: Number(e.target.value) || undefined })} className="w-48 px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-sm dark:bg-slate-800 dark:text-white">
                                <option value="">Sem Serviço...</option>
                                {servicos.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
                              </select>
                              <input type="number" min={1} max={28} value={formEdicao.diaVencimento ?? ''} onChange={(e) => setFormEdicao({ ...formEdicao, diaVencimento: e.target.value ? parseInt(e.target.value) : undefined })} placeholder="Dia (1-28)" className="w-24 px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-sm dark:bg-slate-800 dark:text-white" />
                              
                              <div className="flex gap-2 shrink-0">
                                <button onClick={() => salvarEdicao(cliente.id)} disabled={salvando} className="bg-indigo-600 text-white text-sm font-semibold px-4 py-2 rounded-lg">{salvando ? '⏳' : 'Salvar'}</button>
                                <button onClick={() => setEditandoId(null)} className="bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300 text-sm font-semibold px-4 py-2 rounded-lg">Cacelar</button>
                              </div>
                            </div>
                          </td>
                        ) : (
                          <>
                            {/* Coluna Cliente */}
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <div>
                                  <p className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2">
                                    {cliente.nome}
                                    {cliente.temCobrancaAtrasada && <span title="Cliente com cobrança atrasada" className="flex h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-red-100 dark:ring-red-900"></span>}
                                  </p>
                                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                    ID: #{cliente.id} {cliente.asaasCustomerId ? '' : '• Sem Asaas'}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* Coluna Contato */}
                            <td className="p-4">
                              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{cliente.telefone || 'Sem telefone'}</p>
                              {cliente.email && <p className="text-xs text-gray-500 dark:text-gray-400">{cliente.email}</p>}
                            </td>

                            {/* Coluna Assinatura */}
                            <td className="p-4">
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 border border-blue-100 dark:border-blue-800">
                                {cliente.servicoContratado || 'Nenhum'}
                              </span>
                              {cliente.diaVencimento && (
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 flex items-center gap-1">
                                  📅 Dia {cliente.diaVencimento}
                                </p>
                              )}
                            </td>

                            {/* Coluna Ações */}
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                {cliente.temCobrancaAtrasada && (
                                  <button onClick={() => setHistoricoCliente({ id: cliente.id, nome: cliente.nome })} className="hidden sm:inline-flex px-3 py-1.5 text-xs font-bold bg-red-50 text-red-700 rounded-lg hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 dark:hover:bg-red-900/50 transition-colors border border-red-200 dark:border-red-800/50">
                                    ⚠️ Cobrar
                                  </button>
                                )}
                                <button onClick={() => setClienteVisualizado(cliente)} className="px-3 py-1.5 text-xs font-bold bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400 dark:hover:bg-indigo-900/50 transition-colors border border-indigo-100 dark:border-indigo-800/50">
                                  Ver Perfil
                                </button>
                                <MenuAcoesCliente clienteId={cliente.id} clienteNome={cliente.nome} token={token} statusCliente={cliente.statusCliente} notificando={notificandoId === cliente.id} subscription={cliente.subscription} onNotificar={() => enviarAlertaManual(cliente.id, cliente.nome)} onEditar={() => { setEditandoId(cliente.id); setFormEdicao(cliente) }} onRemover={() => removerCliente(cliente.id, cliente.nome)} onReativarAssinatura={() => buscarDadosIniciais(true)} onReenviarAcesso={() => handleReenviarAcesso(cliente.id)} />
                              </div>
                            </td>
                          </>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Rodapé da Paginação */}
            {totalPaginas > 0 && (
              <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 gap-4">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Mostrando <span className="font-bold text-gray-900 dark:text-white">{listaFiltrada.length === 0 ? 0 : indexInicio + 1}</span> até <span className="font-bold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, listaFiltrada.length)}</span> de <span className="font-bold text-gray-900 dark:text-white">{listaFiltrada.length}</span> clientes
                </span>
                
                <div className="flex items-center gap-2">
                  <button onClick={() => setPaginaAtual(prev => Math.max(prev - 1, 1))} disabled={paginaAtual === 1} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm">
                    Anterior
                  </button>
                  <span className="text-sm font-medium text-gray-600 dark:text-gray-400 px-2">
                    Página {paginaAtual} de {totalPaginas}
                  </span>
                  <button onClick={() => setPaginaAtual(prev => Math.min(prev + 1, totalPaginas))} disabled={paginaAtual === totalPaginas} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm">
                    Próxima
                  </button>
                </div>
              </div>
            )}
          </div>

          {historicoCliente && <HistoricoCobrancasModal clienteId={historicoCliente.id} clienteNome={historicoCliente.nome} token={token} onClose={() => setHistoricoCliente(null)} />}
          {conviteAberto && <ConviteWhatsAppModal nome={conviteAberto.nome} telefone={conviteAberto.telefone} matricula={conviteAberto.matricula} tokenAcesso={conviteAberto.tokenAcesso} onClose={() => setConviteAberto(null)} />}
        </>
      )}
    </div>
  )
}
