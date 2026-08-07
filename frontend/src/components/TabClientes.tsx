import { useState, useEffect } from 'react'
import { formatarTelefone, limparFormato, converterValorParaBackend } from '../utils/formatters'
import MenuAcoesCliente from './MenuAcoesCliente'
import HistoricoCobrancasModal from './HistoricoCobrancasModal'
import ConviteWhatsAppModal from './ConviteWhatsAppModal'
import EmptyState from './EmptyState'
import { PerfilCliente } from './PerfilCliente'
import { useToast } from '../contexts/ToastContext'
import FormCriarCliente from './FormCriarCliente' // ✅ Nosso novo componente!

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
// ⚡ CACHE GLOBAL (Sobrevive à destruição do componente ao trocar de aba)
// ============================================================
let cacheClientesGlobal: ClienteAdmin[] | null = null
let cacheServicosGlobal: Servico[] | null = null

// 🛠️ TRADUTOR DE ERROS (usado para edições e deleções)
function traduzirErro(mensagemOriginal: string): string {
  const msg = mensagemOriginal.toLowerCase()
  if (msg.includes('duplicate key') && msg.includes('email')) return 'Já existe uma conta cadastrada com este E-mail.'
  if (msg.includes('duplicate key') && (msg.includes('cpf') || msg.includes('cnpj'))) return 'Já existe uma conta cadastrada com este CPF/CNPJ.'
  return mensagemOriginal
}

export default function TabClientes({ token, onUpdateAnalytics }: TabClientesProps) {
  const { mostrarToast } = useToast()

  // Se já temos cache, inicializa com ele para renderizar instantaneamente
  const [clientes, setClientes] = useState<ClienteAdmin[]>(cacheClientesGlobal || [])
  const [servicos, setServicos] = useState<Servico[]>(cacheServicosGlobal || [])
  
  // Se já tem cache, o carregamento inicial é false! Adeus delay.
  const [carregando, setCarregando] = useState<boolean>(!cacheClientesGlobal)
  const [erro, setErro] = useState('')
  
  const [filtroBusca, setFiltroBusca] = useState('')
  const [ordenacao, setOrdenacao] = useState<'recentes' | 'alfabetica'>('recentes')
  const [mostrarAtrasados, setMostrarAtrasados] = useState(false)
  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 5

  const [mostrarFormNovaConta, setMostrarFormNovaConta] = useState(false)
  const [clienteVisualizado, setClienteVisualizado] = useState<ClienteAdmin | null>(null)

  const [conviteAberto, setConviteAberto] = useState<{ nome: string; telefone: string; matricula: string; tokenAcesso: string } | null>(null)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [formEdicao, setFormEdicao] = useState<Partial<ClienteAdmin>>({})
  const [salvando, setSalvando] = useState(false)
  const [notificandoId, setNotificandoId] = useState<number | null>(null)
  const [historicoCliente, setHistoricoCliente] = useState<{ id: number; nome: string } | null>(null)

  const buscarDadosIniciais = async (forcarAtualizacao = false) => {
    // Se já temos cache e não foi pedido para forçar atualização, usa o cache silenciosamente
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
      const listaClientes = dataClientes.data || []
      
      // Atualiza o cache global de clientes
      cacheClientesGlobal = listaClientes
      setClientes(listaClientes)

      const resServicos = await fetch(`${BACKEND_URL}/api/servicos`, { headers: { Authorization: `Bearer ${token}` } })
      if (!resServicos.ok) throw new Error('Falha ao carregar serviços')
      const dataServicos = await resServicos.json()
      const listaServicos = dataServicos.data || []
      
      // Atualiza o cache global de serviços
      cacheServicosGlobal = listaServicos
      setServicos(listaServicos)

    } catch (err) {
      console.error('Erro ao buscar dados:', err)
      setErro('Não foi possível carregar os dados. Verifique a conexão.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    buscarDadosIniciais()
  }, [])

  // ✅ Função que lida com o sucesso vindo do FormCriarCliente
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
    cacheClientesGlobal = null // Invalida o cache para forçar recarregamento fresco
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
      const data = await response.json().catch(() => null)
      if (!response.ok) throw new Error(data?.message || 'Erro ao salvar')
      
      mostrarToast('Cliente atualizado com sucesso!', 'sucesso')
      setEditandoId(null)
      cacheClientesGlobal = null // Invalida o cache
      await buscarDadosIniciais(true)
      onUpdateAnalytics()
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao salvar alterações.'), 'erro')
    } finally {
      setSalvando(false)
    }
  }

  const removerCliente = async (clienteId: number, nome: string) => {
    const confirmado = window.confirm(`Tem certeza que deseja remover "${nome}"?`)
    if (!confirmado) return
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error(await response.text() || 'Erro ao remover')
      mostrarToast(`Cliente "${nome}" removido.`, 'sucesso')
      cacheClientesGlobal = null // Invalida o cache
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
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.message || 'Erro ao gerar novo acesso')
      }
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

  let listaFiltrada = clientes.filter((c) => c.nome.toLowerCase().includes(filtroBusca.toLowerCase()) || (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) || c.telefone.includes(filtroBusca))
  if (mostrarAtrasados) listaFiltrada = listaFiltrada.filter(c => c.temCobrancaAtrasada)
  listaFiltrada.sort((a, b) => ordenacao === 'alfabetica' ? a.nome.localeCompare(b.nome) : b.id - a.id)

  const totalPaginas = Math.ceil(listaFiltrada.length / itensPorPagina) || 1
  const clientesPaginados = listaFiltrada.slice((paginaAtual - 1) * itensPorPagina, paginaAtual * itensPorPagina)

  return (
    <div>
      {clienteVisualizado ? (
        <PerfilCliente cliente={clienteVisualizado} onVoltar={() => setClienteVisualizado(null)} token={token} BACKEND_URL={BACKEND_URL} />
      ) : (
        <>
          <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
            <button onClick={handleExportarCSV} className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 transition-colors">
              Exportar CSV
            </button>
            <div className="flex gap-3">
              <button onClick={() => buscarDadosIniciais(true)} disabled={carregando} className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 transition-colors disabled:opacity-50">
                🔄 Atualizar
              </button>
              {!mostrarFormNovaConta && (
                <button onClick={() => setMostrarFormNovaConta(true)} className="px-4 py-2 rounded-lg font-semibold text-sm transition-all bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg hover:scale-105">
                  ➕ Criar nova conta
                </button>
              )}
            </div>
          </div>

          {/* ✅ COMPONENTE EXTERNO RENDERIZADO AQUI */}
          {mostrarFormNovaConta && (
            <FormCriarCliente 
              token={token} 
              servicos={servicos} 
              onCancelar={() => setMostrarFormNovaConta(false)} 
              onSucesso={handleCriacaoSucesso} 
            />
          )}

          {!carregando && !erro && clientes.length > 0 && (
            <div className="mb-6 space-y-3">
              <input type="text" placeholder="Buscar por nome, email ou telefone..." className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-indigo-500 outline-none transition-all" value={filtroBusca} onChange={(e) => { setFiltroBusca(e.target.value); setPaginaAtual(1) }} />
              <div className="flex gap-3 flex-wrap">
                <select value={ordenacao} onChange={(e) => { setOrdenacao(e.target.value as 'recentes' | 'alfabetica'); setPaginaAtual(1) }} className="px-3 py-2 bg-white border-2 border-gray-200 rounded-lg text-sm font-semibold outline-none focus:border-indigo-500">
                  <option value="recentes">🕒 Mais recentes</option>
                  <option value="alfabetica">🔤 Ordem Alfabética</option>
                </select>
                <button onClick={() => { setMostrarAtrasados(!mostrarAtrasados); setPaginaAtual(1) }} className={`px-3 py-2 text-sm font-semibold rounded-lg border-2 transition-colors ${ mostrarAtrasados ? 'bg-red-100 border-red-300 text-red-700' : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'}`}>
                  {mostrarAtrasados ? '❌ Limpar filtro de atraso' : '⚠️ Somente Atrasados'}
                </button>
              </div>
            </div>
          )}

          {carregando ? (
            <p className="text-gray-500">Carregando...</p>
          ) : erro ? (
            <p className="text-red-600">{erro}</p>
          ) : clientes.length === 0 ? (
            <EmptyState icone="👥" titulo="Nenhum cliente" subtitulo='Use "➕ Criar nova conta"' />
          ) : listaFiltrada.length === 0 ? (
            <EmptyState icone="🔍" titulo="Nenhum encontrado" subtitulo="Tente outro termo." />
          ) : (
            <>
              <div className="space-y-4">
                {clientesPaginados.map((cliente) => (
                  <div key={cliente.id} className="border-2 border-gray-100 dark:border-slate-800 rounded-lg p-3">
                    {editandoId === cliente.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input value={formEdicao.nome || ''} onChange={(e) => setFormEdicao({ ...formEdicao, nome: e.target.value })} placeholder="Nome" className="w-full px-3 py-2 border-2 rounded-lg" />
                          <input value={formEdicao.telefone || ''} onChange={(e) => setFormEdicao({ ...formEdicao, telefone: formatarTelefone(e.target.value) })} placeholder="(11) 99999-9999" className="w-full px-3 py-2 border-2 rounded-lg" />
                          <select value={formEdicao.servico_id || ''} onChange={(e) => setFormEdicao({ ...formEdicao, servico_id: Number(e.target.value) || undefined })} className="w-full px-3 py-2 border-2 rounded-lg">
                            <option value="">Selecione um serviço...</option>
                            {servicos.map(s => <option key={s.id} value={s.id}>{s.nome}</option>)}
                          </select>
                          <input type="number" min={1} max={28} value={formEdicao.diaVencimento ?? ''} onChange={(e) => setFormEdicao({ ...formEdicao, diaVencimento: e.target.value ? parseInt(e.target.value) : undefined })} placeholder="Vencimento 1-28" className="w-full px-3 py-2 border-2 rounded-lg" />
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => salvarEdicao(cliente.id)} disabled={salvando} className="bg-indigo-600 text-white font-semibold px-4 py-2 rounded-lg">{salvando ? 'Salvando...' : 'Salvar'}</button>
                          <button onClick={() => setEditandoId(null)} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg">Cancelar</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div className="flex items-center gap-2">
                          <p className="font-bold text-gray-800 dark:text-white text-lg">{cliente.nome}</p>
                          {!cliente.asaasCustomerId && <span title="Sem assinatura configurada no Asaas" className="text-xs">🧾⚠️</span>}
                          {cliente.temCobrancaAtrasada && <span title="Cliente com cobrança atrasada" className="text-xs">🔴</span>}
                        </div>
                        <div className="flex gap-2 flex-wrap items-center">
                          <button onClick={() => setClienteVisualizado(cliente)} className="px-3 py-1.5 text-sm font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition" title="Ver Perfil Completo">➡️ Perfil</button> 
                          {cliente.temCobrancaAtrasada && <button onClick={() => setHistoricoCliente({ id: cliente.id, nome: cliente.nome })} className="bg-red-50 text-red-700 text-sm font-semibold px-3 py-1.5 rounded-lg hover:bg-red-100 transition-colors">⚠️ Cobrar</button>}
                          <MenuAcoesCliente clienteId={cliente.id} clienteNome={cliente.nome} token={token} statusCliente={cliente.statusCliente} notificando={notificandoId === cliente.id} subscription={cliente.subscription} onNotificar={() => enviarAlertaManual(cliente.id, cliente.nome)} onEditar={() => { setEditandoId(cliente.id); setFormEdicao(cliente) }} onRemover={() => removerCliente(cliente.id, cliente.nome)} onReativarAssinatura={() => buscarDadosIniciais(true)} onReenviarAcesso={() => handleReenviarAcesso(cliente.id)} />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {totalPaginas > 1 && (
                <div className="flex justify-center gap-3 mt-8">
                  <button disabled={paginaAtual === 1} onClick={() => setPaginaAtual((p) => p - 1)} className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors">Anterior</button>
                  <span className="text-base font-bold text-gray-600 flex items-center">Pág {paginaAtual} de {totalPaginas}</span>
                  <button disabled={paginaAtual === totalPaginas} onClick={() => setPaginaAtual((p) => p + 1)} className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors">Próxima</button>
                </div>
              )}
            </>
          )}
          {historicoCliente && <HistoricoCobrancasModal clienteId={historicoCliente.id} clienteNome={historicoCliente.nome} token={token} onClose={() => setHistoricoCliente(null)} />}
          {conviteAberto && <ConviteWhatsAppModal nome={conviteAberto.nome} telefone={conviteAberto.telefone} matricula={conviteAberto.matricula} tokenAcesso={conviteAberto.tokenAcesso} onClose={() => setConviteAberto(null)} />}
        </>
      )}
    </div>
  )
}
