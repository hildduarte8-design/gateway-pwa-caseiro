import { useState, useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import { formatarCPFouCNPJ, formatarValor, formatarTelefone, limparFormato, converterValorParaBackend } from '../utils/formatters'
import MenuAcoesCliente from './MenuAcoesCliente'
import HistoricoCobrancasModal from './HistoricoCobrancasModal'
import ConviteWhatsAppModal from './ConviteWhatsAppModal'
import EmptyState from './EmptyState'
import { PerfilCliente } from './PerfilCliente'
import { ModalConfirmaExpurgo } from './ModalConfirmaExpurgo'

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
}

interface Servico {
  id: number
  nome: string
  preco: string | number
  descricao?: string
}

interface TabClientesProps {
  token: string
  onMensagem: (msg: { tipo: 'erro' | 'sucesso'; texto: string }) => void
  onUpdateAnalytics: () => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function TabClientes({ token, onMensagem, onUpdateAnalytics }: TabClientesProps) {
  const [clientes, setClientes] = useState<ClienteAdmin[]>([])
  const [servicos, setServicos] = useState<Servico[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  
  // ============ ESTADOS DE FILTRO E ORDENAÇÃO ============
  const [filtroBusca, setFiltroBusca] = useState('')
  const [ordenacao, setOrdenacao] = useState<'recentes' | 'alfabetica'>('recentes')
  const [mostrarAtrasados, setMostrarAtrasados] = useState(false)
  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 5

  const [mostrarFormNovaConta, setMostrarFormNovaConta] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  const [clienteVisualizado, setClienteVisualizado] = useState<ClienteAdmin | null>(null)

  const [novaContaForm, setNovaContaForm] = useState({
    nome: '', telefone: '', servicoId: '', diaVencimento: '', email: '',
    cpfCnpj: '', valorMensalidade: '',
  })
  const [criandoConta, setCriandoConta] = useState(false)

  const [conviteAberto, setConviteAberto] = useState<{ nome: string; telefone: string; matricula: string; tokenAcesso: string } | null>(null)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [formEdicao, setFormEdicao] = useState<Partial<ClienteAdmin>>({})
  const [salvando, setSalvando] = useState(false)
  const [notificandoId, setNotificandoId] = useState<number | null>(null)
  const [historicoCliente, setHistoricoCliente] = useState<{ id: number; nome: string } | null>(null)

  // LGPD: Estado para o modal de expurgo permanente
  const [clienteParaExpurgar, setClienteParaExpurgar] = useState<number | null>(null)

  const buscarDadosIniciais = async () => {
    setCarregando(true)
    setErro('')
    try {
      const resClientes = await fetch(`${BACKEND_URL}/api/admin/clientes`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!resClientes.ok) throw new Error('Falha ao carregar clientes')
      const dataClientes = await resClientes.json()
      setClientes(dataClientes.data || [])

      const resServicos = await fetch(`${BACKEND_URL}/api/servicos`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!resServicos.ok) throw new Error('Falha ao carregar serviços')
      const dataServicos = await resServicos.json()
      setServicos(dataServicos.data || [])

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

  useEffect(() => {
    if (!mostrarFormNovaConta || !formRef.current) return
    const doScroll = () => {
      if (!formRef.current) return
      formRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    doScroll()
    const timeout1 = setTimeout(doScroll, 200)
    const timeout2 = setTimeout(doScroll, 500)
    return () => {
      clearTimeout(timeout1)
      clearTimeout(timeout2)
    }
  }, [mostrarFormNovaConta])

  const handleServicoChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const servicoIdStr = e.target.value;
    if (!servicoIdStr) {
      setNovaContaForm({ ...novaContaForm, servicoId: '', valorMensalidade: '' })
      return;
    }
    const servicoEscolhido = servicos.find(s => s.id === Number(servicoIdStr));
    setNovaContaForm({ 
      ...novaContaForm, 
      servicoId: servicoIdStr,
      valorMensalidade: servicoEscolhido ? formatarValor(servicoEscolhido.preco.toString()) : ''
    })
  }

  const handleCriarConta = async (e: FormEvent) => {
    e.preventDefault()
    setCriandoConta(true)
    try {
      const payload = {
        ...novaContaForm,
        cpfCnpj: novaContaForm.cpfCnpj ? limparFormato(novaContaForm.cpfCnpj) : '',
        telefone: novaContaForm.telefone ? limparFormato(novaContaForm.telefone) : '',
        valorMensalidade: novaContaForm.valorMensalidade
          ? converterValorParaBackend(String(novaContaForm.valorMensalidade))
          : '',
        diaVencimento: novaContaForm.diaVencimento ? Number(novaContaForm.diaVencimento) : undefined,
        servico_id: novaContaForm.servicoId ? Number(novaContaForm.servicoId) : null,
        servicoContratado: novaContaForm.servicoId 
          ? servicos.find(s => s.id === Number(novaContaForm.servicoId))?.nome 
          : null
      }

      const response = await fetch(`${BACKEND_URL}/api/admin/clientes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Erro ao criar cliente (${response.status}): ${errorText}`)
      }

      const data = await response.json()

      if (data.data?.asaas?.erro) {
        onMensagem({
          tipo: 'erro',
          texto: `Cliente "${novaContaForm.nome}" criado, mas a assinatura falhou: ${data.data.asaas.erro}`
        })
      } else if (data.data?.asaas) {
        onMensagem({ tipo: 'sucesso', texto: `Conta criada com assinatura recorrente no Asaas!` })
      } else {
        onMensagem({ tipo: 'sucesso', texto: `Conta criada com sucesso!` })
      }

      setConviteAberto({
        nome: novaContaForm.nome,
        telefone: novaContaForm.telefone,
        matricula: data.data?.cliente?.matricula || '',
        tokenAcesso: data.data?.tokenAcesso || '',
      })
      
      setNovaContaForm({ nome: '', telefone: '', servicoId: '', diaVencimento: '', email: '', cpfCnpj: '', valorMensalidade: '' })
      setMostrarFormNovaConta(false)
      await buscarDadosIniciais()
      onUpdateAnalytics()
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao criar conta.' })
    } finally {
      setCriandoConta(false)
    }
  }

  const salvarEdicao = async (clienteId: number) => {
    setSalvando(true)
    try {
      const payload = {
        ...formEdicao,
        cpfCnpj: formEdicao.cpfCnpj ? limparFormato(formEdicao.cpfCnpj) : undefined,
        telefone: formEdicao.telefone ? limparFormato(formEdicao.telefone) : undefined,
        valorMensalidade: formEdicao.valorMensalidade
          ? converterValorParaBackend(String(formEdicao.valorMensalidade))
          : undefined,
        servico_id: formEdicao.servico_id ? Number(formEdicao.servico_id) : null,
      }
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })
      if (!response.ok) throw new Error(await response.text() || 'Erro ao salvar')
      
      onMensagem({ tipo: 'sucesso', texto: 'Cliente atualizado com sucesso!' })
      setEditandoId(null)
      await buscarDadosIniciais()
      onUpdateAnalytics()
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao salvar alterações.' })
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
      onMensagem({ tipo: 'sucesso', texto: `Cliente "${nome}" removido.` })
      await buscarDadosIniciais()
      onUpdateAnalytics()
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao remover cliente.' })
    }
  }

  const handleReenviarAcesso = async (clienteId: number) => {
  try {
    const clienteAlvo = clientes.find(c => c.id === clienteId)
    
    if (!clienteAlvo) {
      onMensagem({ tipo: 'erro', texto: 'Cliente não encontrado na lista.' })
      return
    }

    onMensagem({ tipo: 'sucesso', texto: 'Gerando novo link de acesso...' })

    const response = await fetch(
      `${BACKEND_URL}/api/admin/clientes/${clienteId}/reenviar-acesso`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }
    )

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.message || 'Erro ao gerar novo acesso')
    }

    const data = await response.json()

    setConviteAberto({
      nome: clienteAlvo.nome,
      telefone: clienteAlvo.telefone,
      matricula: clienteAlvo.criado_em || '',
      tokenAcesso: data.data.tokenAcesso,
    })

    onMensagem({ tipo: 'sucesso', texto: 'Link gerado! Envie via WhatsApp.' })
  } catch (err: any) {
    console.error('Erro ao reenviar acesso:', err)
    onMensagem({ tipo: 'erro', texto: err.message })
  }
}

  const enviarAlertaManual = async (clienteId: number, nome: string) => {
    setNotificandoId(clienteId)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/notificar/${clienteId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error(await response.text() || 'Erro ao notificar')
      onMensagem({ tipo: 'sucesso', texto: `Alerta enviado para ${nome}.` })
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao enviar alerta.' })
    } finally {
      setNotificandoId(null)
    }
  }

  const handleExportarCSV = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/exportar-clientes`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!response.ok) throw new Error('Erro ao exportar')
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'clientes-gateway.csv'
      document.body.appendChild(a)
      a.click()
      a.remove()
      onMensagem({ tipo: 'sucesso', texto: 'Relatório baixado!' })
    } catch (err) {
      onMensagem({ tipo: 'erro', texto: 'Erro ao baixar relatório.' })
    }
  }

  // ============ LÓGICA DE FILTRAGEM E ORDENAÇÃO ============
  let listaFiltrada = clientes.filter((c) =>
    c.nome.toLowerCase().includes(filtroBusca.toLowerCase()) ||
    (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) ||
    c.telefone.includes(filtroBusca)
  )

  if (mostrarAtrasados) {
    listaFiltrada = listaFiltrada.filter(c => c.temCobrancaAtrasada)
  }

  listaFiltrada.sort((a, b) => {
    if (ordenacao === 'alfabetica') {
      return a.nome.localeCompare(b.nome)
    } else {
      return b.id - a.id // Simula "Mais Recentes" pelos IDs maiores
    }
  })

  const totalPaginas = Math.ceil(listaFiltrada.length / itensPorPagina) || 1
  const clientesPaginados = listaFiltrada.slice(
    (paginaAtual - 1) * itensPorPagina,
    paginaAtual * itensPorPagina
  )

  return (
    <div>
      {clienteVisualizado ? (
        <PerfilCliente
          cliente={clienteVisualizado}
          onVoltar={() => setClienteVisualizado(null)}
          token={token}
          BACKEND_URL={BACKEND_URL}
        />
      ) : (
        <>
          {/* ============ BARRA DE AÇÕES INICIAIS ============ */}
          <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
            <button
              onClick={handleExportarCSV}
              className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 transition-colors"
            >
              Exportar CSV
            </button>
            <div className="flex gap-3">
              <button
                onClick={buscarDadosIniciais}
                disabled={carregando}
                className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 transition-colors disabled:opacity-50"
              >
                🔄 Atualizar
              </button>
              <button
                onClick={() => setMostrarFormNovaConta(!mostrarFormNovaConta)}
                className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                  mostrarFormNovaConta
                    ? 'bg-gray-200 dark:bg-slate-700 text-gray-900 dark:text-white hover:bg-gray-300'
                    : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg hover:scale-105'
                }`}
              >
                {mostrarFormNovaConta ? '✕ Cancelar' : '➕ Criar nova conta'}
              </button>
            </div>
          </div>

          {/* ============ FORMULÁRIO DE CRIAÇÃO ============ */}
          {mostrarFormNovaConta && (
            <form ref={formRef} onSubmit={handleCriarConta} className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-200 rounded-lg space-y-3" style={{ scrollMarginTop: '120px' }}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-gray-600 mb-1 text-sm">Nome</label>
                  <input required value={novaContaForm.nome} onChange={(e) => setNovaContaForm({ ...novaContaForm, nome: e.target.value })} className="w-full px-3 py-2 border-2 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1 text-sm">Telefone</label>
                  <input inputMode="tel" value={novaContaForm.telefone} onChange={(e) => setNovaContaForm({ ...novaContaForm, telefone: formatarTelefone(e.target.value) })} placeholder="(11) 99999-9999" className="w-full px-3 py-2 border-2 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1 text-sm">CPF/CNPJ</label>
                  <input inputMode="numeric" value={novaContaForm.cpfCnpj} onChange={(e) => setNovaContaForm({ ...novaContaForm, cpfCnpj: formatarCPFouCNPJ(e.target.value) })} placeholder="000.000.000-00" className="w-full px-3 py-2 border-2 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1 text-sm">Serviço Oferecido</label>
                  <select value={novaContaForm.servicoId} onChange={handleServicoChange} className="w-full px-3 py-2 border-2 rounded-lg">
                    <option value="">Selecione um serviço...</option>
                    {servicos.map(servico => (
                      <option key={servico.id} value={servico.id}>{servico.nome} - R$ {servico.preco}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1 text-sm">Valor Mensalidade (R$)</label>
                  <input inputMode="decimal" value={novaContaForm.valorMensalidade} onChange={(e) => setNovaContaForm({ ...novaContaForm, valorMensalidade: formatarValor(e.target.value) })} disabled={!!novaContaForm.servicoId} className={`w-full px-3 py-2 border-2 rounded-lg ${novaContaForm.servicoId ? 'bg-gray-100 opacity-80' : 'bg-white'}`} />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1 text-sm">Dia de Vencimento</label>
                  <input inputMode="numeric" min="1" max="28" value={novaContaForm.diaVencimento} onChange={(e) => setNovaContaForm({ ...novaContaForm, diaVencimento: e.target.value })} placeholder="Ex: 5" className="w-full px-3 py-2 border-2 rounded-lg" />
                </div>
                <div>
                  <label className="block font-semibold text-gray-600 mb-1 text-sm">Email</label>
                  <input type="email" required value={novaContaForm.email} onChange={(e) => setNovaContaForm({ ...novaContaForm, email: e.target.value })} className="w-full px-3 py-2 border-2 rounded-lg" />
                </div>
              </div>
              <button type="submit" disabled={criandoConta} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2 rounded-lg w-full mt-4">
                {criandoConta ? 'Criando...' : '➕ Criar Conta'}
              </button>
            </form>
          )}

          {/* ============ BARRA DE BUSCA E FILTROS ============ */}
          {!carregando && !erro && clientes.length > 0 && (
            <div className="mb-6 space-y-3">
              <input
                type="text"
                placeholder="Buscar por nome, email ou telefone..."
                className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-lg focus:border-indigo-500 outline-none transition-all"
                value={filtroBusca}
                onChange={(e) => {
                  setFiltroBusca(e.target.value)
                  setPaginaAtual(1)
                }}
              />
              <div className="flex gap-3 flex-wrap">
                <select
                  value={ordenacao}
                  onChange={(e) => {
                    setOrdenacao(e.target.value as 'recentes' | 'alfabetica')
                    setPaginaAtual(1)
                  }}
                  className="px-3 py-2 bg-white border-2 border-gray-200 rounded-lg text-sm font-semibold outline-none focus:border-indigo-500"
                >
                  <option value="recentes">🕒 Mais recentes</option>
                  <option value="alfabetica">🔤 Ordem Alfabética</option>
                </select>

                <button
                  onClick={() => {
                    setMostrarAtrasados(!mostrarAtrasados)
                    setPaginaAtual(1)
                  }}
                  className={`px-3 py-2 text-sm font-semibold rounded-lg border-2 transition-colors ${
                    mostrarAtrasados
                      ? 'bg-red-100 border-red-300 text-red-700'
                      : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  {mostrarAtrasados ? '❌ Limpar filtro de atraso' : '⚠️ Somente Atrasados'}
                </button>
              </div>
            </div>
          )}

          {/* ============ LISTAGEM DE CLIENTES ============ */}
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
                        {/* MANTIVE O FORMULÁRIO DE EDIÇÃO INTACTO */}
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
                          {!cliente.asaasCustomerId && (
                            <span title="Sem assinatura configurada no Asaas" className="text-xs">🧾⚠️</span>
                          )}
                          {cliente.temCobrancaAtrasada && (
                            <span title="Cliente com cobrança atrasada" className="text-xs">🔴</span>
                          )}
                        </div>

                        {/* ============ BOTÕES ENXUTOS ============ */}
                        <div className="flex gap-2 flex-wrap items-center">
                          <button
                            onClick={() => setClienteVisualizado(cliente)}
                            className="px-3 py-1.5 text-sm font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition"
                            title="Ver Perfil Completo"
                          >
                            ➡️ Perfil
                          </button>
                          <button
                            onClick={() => setClienteParaExpurgar(cliente.id)}
                            className="px-3 py-1.5 text-sm font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition"
                            title="LGPD C-02: Deletar permanentemente"
                          >
                            🗑️ Expurgar
                          </button>

                          {cliente.temCobrancaAtrasada && (
                            <button
                              onClick={() => setHistoricoCliente({ id: cliente.id, nome: cliente.nome })}
                              className="bg-red-50 text-red-700 text-sm font-semibold px-3 py-1.5 rounded-lg hover:bg-red-100 transition-colors"
                            >
                              ⚠️ Cobrar
                            </button>
                          )}

                          <MenuAcoesCliente
                            clienteId={cliente.id}
                            clienteNome={cliente.nome}
                            token={token}
                            statusCliente={cliente.statusCliente}
                            notificando={notificandoId === cliente.id}
                            subscription={cliente.subscription}
                            onNotificar={() => enviarAlertaManual(cliente.id, cliente.nome)}
                            onEditar={() => {
                              setEditandoId(cliente.id)
                              setFormEdicao(cliente)
                            }}
                            onRemover={() => removerCliente(cliente.id, cliente.nome)}
                            onReativarAssinatura={buscarDadosIniciais}
                            onReenviarAcesso={() => handleReenviarAcesso(cliente.id)}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {totalPaginas > 1 && (
                <div className="flex justify-center gap-3 mt-8">
                  <button disabled={paginaAtual === 1} onClick={() => setPaginaAtual((p) => p - 1)} className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors">
                    Anterior
                  </button>
                  <span className="text-base font-bold text-gray-600 flex items-center">
                    Pág {paginaAtual} de {totalPaginas}
                  </span>
                  <button disabled={paginaAtual === totalPaginas} onClick={() => setPaginaAtual((p) => p + 1)} className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors">
                    Próxima
                  </button>
                </div>
              )}
            </>
          )}

          {/* ============ MODAL DE COBRANÇA ============ */}
          {historicoCliente && (
            <HistoricoCobrancasModal
              clienteId={historicoCliente.id}
              clienteNome={historicoCliente.nome}
              token={token}
              onClose={() => setHistoricoCliente(null)}
            />
          )}

          {/* ============ MODAL WHATSAPP ============ */}
          {conviteAberto && (
            <ConviteWhatsAppModal
              nome={conviteAberto.nome}
              telefone={conviteAberto.telefone}
              matricula={conviteAberto.matricula}
              tokenAcesso={conviteAberto.tokenAcesso}
              onClose={() => setConviteAberto(null)}
            />
          )}

          {/* ============ MODAL EXPURGO LGPD ============ */}
          {clienteParaExpurgar && (
            <ModalConfirmaExpurgo
              clienteId={clienteParaExpurgar}
              clienteNome={clientes.find(c => c.id === clienteParaExpurgar)?.nome || 'Cliente Desconhecido'}
              onConfirmar={() => {
                setClienteParaExpurgar(null);
                buscarDadosIniciais(); // Atualiza a lista após deletar
                onUpdateAnalytics();
              }}
              onCancelar={() => setClienteParaExpurgar(null)}
            />
          )}
        </>
      )}
    </div>
  )
}
