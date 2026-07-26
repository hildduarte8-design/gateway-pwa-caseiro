import { useState, useEffect, useRef } from 'react'
import type { FormEvent } from 'react'
import { formatarCPFouCNPJ, formatarValor, formatarTelefone, limparFormato, converterValorParaBackend } from '../utils/formatters'
import MenuAcoesCliente from './MenuAcoesCliente'
import HistoricoCobrancasModal from './HistoricoCobrancasModal'
import ConviteWhatsAppModal from './ConviteWhatsAppModal'
import EmptyState from './EmptyState'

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
}

interface TabClientesProps {
  token: string
  onMensagem: (msg: { tipo: 'erro' | 'sucesso'; texto: string }) => void
  onUpdateAnalytics: () => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function TabClientes({ token, onMensagem, onUpdateAnalytics }: TabClientesProps) {
  const [clientes, setClientes] = useState<ClienteAdmin[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 5
  const [mostrarFormNovaConta, setMostrarFormNovaConta] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)
  const [novaContaForm, setNovaContaForm] = useState({
    nome: '', telefone: '', servicoContratado: '', diaVencimento: '', email: '',
    cpfCnpj: '', valorMensalidade: '',
  })
  const [criandoConta, setCriandoConta] = useState(false)

  // Dados do cliente recém-criado, pra exibir o modal de convite via WhatsApp
  const [conviteAberto, setConviteAberto] = useState<{ nome: string; telefone: string; matricula: string; tokenAcesso: string } | null>(null)

  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [formEdicao, setFormEdicao] = useState<Partial<ClienteAdmin>>({})
  const [salvando, setSalvando] = useState(false)

  const [notificandoId, setNotificandoId] = useState<number | null>(null)
  const [historicoCliente, setHistoricoCliente] = useState<{ id: number; nome: string } | null>(null)

  // ============ BUSCA DE CLIENTES ============
  const buscarClientes = async () => {
    setCarregando(true)
    setErro('')
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error('Falha ao carregar clientes')
      const data = await response.json()
      setClientes(data.data || [])
    } catch (err) {
      console.error('Erro ao buscar clientes:', err)
      setErro('Não foi possível carregar os clientes.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    buscarClientes()
  }, [])

  // 🔧 AUTO-SCROLL inteligente quando abre formulário
  // Scroll com retry garantido — funciona em qualquer velocidade de render
  useEffect(() => {
    if (!mostrarFormNovaConta || !formRef.current) {
      console.log('[useEffect] Early return:', { mostrarFormNovaConta, formRefNull: !formRef.current })
      return
    }

    console.log('[useEffect] Tentando scroll para formulário...')

    const doScroll = () => {
      if (!formRef.current) {
        console.log('[doScroll] formRef.current é null!')
        return
      }
      
      const formElement = formRef.current
      const rect = formElement.getBoundingClientRect()
      const formTop = rect.top + window.scrollY
      const headerBuffer = 120
      const targetScroll = Math.max(0, formTop - headerBuffer)
      
      console.log('[doScroll] Cálculos:', {
        'rect.top': rect.top,
        'window.scrollY': window.scrollY,
        'formTop': formTop,
        'headerBuffer': headerBuffer,
        'targetScroll': targetScroll,
        'windowHeight': window.innerHeight,
      })
      
      window.scrollTo({
        top: targetScroll,
        behavior: 'smooth',
      })
      
      console.log('[doScroll] window.scrollTo chamado com:', targetScroll)
    }

    // Tenta logo, depois em 200ms, depois em 500ms pra garantir
    console.log('[useEffect] Tentativa 1 (imediata)')
    doScroll()
    
    const timeout1 = setTimeout(() => {
      console.log('[useEffect] Tentativa 2 (200ms)')
      doScroll()
    }, 200)
    
    const timeout2 = setTimeout(() => {
      console.log('[useEffect] Tentativa 3 (500ms)')
      doScroll()
    }, 500)

    return () => {
      clearTimeout(timeout1)
      clearTimeout(timeout2)
    }
  }, [mostrarFormNovaConta])

 // ============ CRIAR CLIENTE ============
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
        texto: `Cliente "${novaContaForm.nome}" criado, mas a assinatura no Asaas falhou: ${data.data.asaas.erro}`
      })
    } else if (data.data?.asaas) {
      onMensagem({ tipo: 'sucesso', texto: `Conta de "${novaContaForm.nome}" criada com assinatura recorrente no Asaas!` })
    } else {
      onMensagem({ tipo: 'sucesso', texto: `Conta de "${novaContaForm.nome}" criada com sucesso!` })
    }
   // Guarda os dados ANTES de resetar o form, para abrir o modal de convite do WhatsApp.
   // O sistema não utiliza senhas, mas matrícula e token de acesso para o primeiro login.
setConviteAberto({
  nome: novaContaForm.nome,
  telefone: novaContaForm.telefone,
  matricula: data.data?.cliente?.matricula || '',
  tokenAcesso: data.data?.tokenAcesso || '',
})
    setNovaContaForm({ nome: '', telefone: '', servicoContratado: '', diaVencimento: '', email: '', cpfCnpj: '', valorMensalidade: '' })
    setMostrarFormNovaConta(false)
    await buscarClientes()
    onUpdateAnalytics()
  } catch (err: any) {
    onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao criar conta.' })
  } finally {
    setCriandoConta(false)
  }
}

  // ============ EDITAR CLIENTE ============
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
      }

      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || 'Erro ao salvar')
      }

      await response.json()
      onMensagem({ tipo: 'sucesso', texto: 'Cliente atualizado com sucesso!' })
      setEditandoId(null)
      await buscarClientes()
      onUpdateAnalytics()
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao salvar alterações.' })
    } finally {
      setSalvando(false)
    }
  }

  const cancelarEdicao = () => {
    setEditandoId(null)
    setFormEdicao({})
  }

  // ============ REMOVER CLIENTE ============
  const removerCliente = async (clienteId: number, nome: string) => {
    const confirmado = window.confirm(`Tem certeza que deseja remover "${nome}"? O cliente será desativado e poderá ser reativado depois.`)
    if (!confirmado) return
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || 'Erro ao remover')
      }

      await response.json()
      onMensagem({ tipo: 'sucesso', texto: `Cliente "${nome}" removido.` })
      await buscarClientes()
      onUpdateAnalytics()
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao remover cliente.' })
    }
  }

  // ============ NOTIFICAR CLIENTE ============
  const enviarAlertaManual = async (clienteId: number, nome: string) => {
    setNotificandoId(clienteId)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/notificar/${clienteId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || 'Erro ao notificar')
      }

      await response.json()
      onMensagem({ tipo: 'sucesso', texto: `Alerta enviado para ${nome}.` })
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao enviar alerta.' })
    } finally {
      setNotificandoId(null)
    }
  }

  // ============ EXPORTAR CSV ============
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
      onMensagem({ tipo: 'sucesso', texto: 'Relatório baixado com sucesso!' })
    } catch (err) {
      onMensagem({ tipo: 'erro', texto: 'Erro ao baixar relatório.' })
    }
  }

  // ============ FILTRO E PAGINAÇÃO ============
  const clientesFiltrados = clientes.filter((c) =>
    c.nome.toLowerCase().includes(filtroBusca.toLowerCase()) ||
    (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) ||
    c.telefone.includes(filtroBusca)
  )
  const totalPaginas = Math.ceil(clientesFiltrados.length / itensPorPagina) || 1
  const clientesPaginados = clientesFiltrados.slice(
    (paginaAtual - 1) * itensPorPagina,
    paginaAtual * itensPorPagina
  )

  return (
    <div>
      {/* ============ BARRA DE AÇÕES ============ */}
<div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
  <button
    onClick={handleExportarCSV}
    className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors"
  >
    Exportar CSV
  </button>
  <div className="flex gap-3">
    <button
      onClick={buscarClientes}
      disabled={carregando}
      className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors disabled:opacity-50"
    >
      🔄 Atualizar
    </button>
    {/* 🔧 QUICK WIN 1: Destaque no botão "Criar nova conta" */}
    <button
      onClick={() => setMostrarFormNovaConta(!mostrarFormNovaConta)}
      className={`px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
        mostrarFormNovaConta
          ? 'bg-gray-200 dark:bg-slate-700 text-gray-900 dark:text-white hover:bg-gray-300 dark:hover:bg-slate-600'
          : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/50 dark:shadow-indigo-600/50 hover:scale-105'
      }`}
    >
      {mostrarFormNovaConta ? '✕ Cancelar' : '➕ Criar nova conta'}
    </button>
  </div>
</div>

     {/* ============ FORMULÁRIO DE CRIAÇÃO ============ */}
      {mostrarFormNovaConta && (
        <form ref={formRef} onSubmit={handleCriarConta} className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-200 dark:border-indigo-800/50 rounded-lg space-y-3 transition-colors">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 text-sm">Nome</label>
              <input
                required
                value={novaContaForm.nome}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, nome: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 text-sm">Telefone</label>
              <input
                inputMode="tel"
                value={novaContaForm.telefone}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, telefone: formatarTelefone(e.target.value) })}
                placeholder="(11) 99999-9999"
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 text-sm">CPF/CNPJ</label>
              {/* 🔧 QUICK WIN 3: Teclado numérico no CPF */}
              <input
                inputMode="numeric"
                value={novaContaForm.cpfCnpj}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, cpfCnpj: formatarCPFouCNPJ(e.target.value) })}
                placeholder="000.000.000-00 ou 00.000.000/0000-00"
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 text-sm">Valor Mensalidade (R$)</label>
              <input
                inputMode="decimal"
                value={novaContaForm.valorMensalidade}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, valorMensalidade: formatarValor(e.target.value) })}
                placeholder="0,00"
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 text-sm">Dia de Vencimento</label>
              <input
                inputMode="numeric"
                min="1"
                max="28"
                value={novaContaForm.diaVencimento}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, diaVencimento: e.target.value })}
                placeholder="Ex: 5"
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 text-sm">Email</label>
              <input
                type="email"
                required
                value={novaContaForm.email}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, email: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
          {/* 🔧 QUICK WIN 2: Aumentar fonte nas instruções */}
          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            Preenchendo <strong>CPF/CNPJ, Valor Mensalidade e Dia de Vencimento</strong>, o sistema cria automaticamente uma assinatura recorrente no Asaas.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-400 leading-relaxed">
            Uma senha temporária será gerada automaticamente e enviada ao cliente pelo <strong>WhatsApp</strong>.
          </p>
          <button type="submit" disabled={criandoConta} className="bg-indigo-600 hover:bg-indigo-700 text-white text-base font-semibold px-6 py-2 rounded-lg transition disabled:opacity-50 w-full">
            {criandoConta ? 'Criando...' : '➕ Criar Conta'}
          </button>
        </form>
      )}

      {/* ============ BARRA DE BUSCA ============ */}
      {!carregando && !erro && clientes.length > 0 && (
        <div className="mb-6">
          <input
            type="text"
            placeholder="Buscar por nome, email ou telefone..."
            className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg text-base focus:border-indigo-500 outline-none transition-all text-gray-900 dark:text-white"
            value={filtroBusca}
            onChange={(e) => {
              setFiltroBusca(e.target.value)
              setPaginaAtual(1)
            }}
          />
        </div>
      )}

      {/* ============ LISTAGEM DE CLIENTES ============ */}
      {carregando ? (
        <p className="text-gray-500">Carregando...</p>
      ) : erro ? (
        <p className="text-red-600">{erro}</p>
      ) : clientes.length === 0 ? (
        <EmptyState icone="👥" titulo="Nenhum cliente" subtitulo='Use "➕ Criar nova conta"' />
      ) : clientesFiltrados.length === 0 ? (
        <EmptyState icone="🔍" titulo="Nenhum encontrado" subtitulo="Tente outro termo." />
      ) : (
        <>
          <div className="space-y-4">
            {clientesPaginados.map((cliente) => (
              <div key={cliente.id} className="border-2 border-gray-100 dark:border-slate-800 rounded-lg p-4">
                {editandoId === cliente.id ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        value={formEdicao.nome || ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, nome: e.target.value })}
                        placeholder="Nome do cliente"
                        className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base"
                      />
                      <input
                        value={formEdicao.telefone || ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, telefone: formatarTelefone(e.target.value) })}
                        placeholder="(11) 99999-9999"
                        className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base"
                      />
                      <input
                        value={formEdicao.servicoContratado || ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, servicoContratado: e.target.value })}
                        placeholder="Ex: Rastreamento Veicular"
                        className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base"
                      />
                      <input
                        type="number"
                        min={1}
                        max={28}
                        value={formEdicao.diaVencimento ?? ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, diaVencimento: e.target.value ? parseInt(e.target.value) : undefined })}
                        placeholder="1-28"
                        className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base"
                      />
                      <input
                        value={formEdicao.cpfCnpj || ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, cpfCnpj: formatarCPFouCNPJ(e.target.value) })}
                        placeholder="000.000.000-00 ou 00.000.000/0000-00"
                        className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base"
                      />
                      <input
                        type="text"
                        value={formEdicao.valorMensalidade || ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, valorMensalidade: formatarValor(e.target.value) })}
                        placeholder="0,00"
                        className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base"
                      />
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      Alterar CPF/CNPJ, valor ou dia de vencimento atualiza automaticamente a assinatura no Asaas.
                    </p>
                    <div className="flex gap-2">
                      <button onClick={() => salvarEdicao(cliente.id)} disabled={salvando} className="bg-indigo-600 text-white text-base font-semibold px-4 py-2 rounded-lg">
                        {salvando ? 'Salvando...' : 'Salvar'}
                      </button>
                      <button onClick={cancelarEdicao} className="bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-base px-4 py-2 rounded-lg">
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-gray-800 dark:text-white text-lg">{cliente.nome}</p>
                        {!cliente.asaasCustomerId && (
                          <span title="Sem assinatura configurada no Asaas" className="text-xs">🧾⚠️</span>
                        )}
                        {cliente.temCobrancaAtrasada && (
                          <span title="Cliente com cobrança atrasada" className="text-xs">🔴</span>
                        )}
                      </div>
                      <p className="text-base text-gray-500">{cliente.email}</p>
                      <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        <span>{cliente.telefone || '—'}</span>
                        <span className="ml-4">{cliente.servicoContratado || '—'}</span>
                        <span className="ml-4">Dia {cliente.diaVencimento || '—'}</span>
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => setHistoricoCliente({ id: cliente.id, nome: cliente.nome })}
                        className="bg-amber-50 text-amber-700 text-base font-semibold px-3 py-2 rounded-lg hover:bg-amber-100 transition-colors"
                      >
                        📄 Cobranças
                      </button>
                      <MenuAcoesCliente
  clienteId={cliente.id}
  clienteNome={cliente.nome}
  telefone={cliente.telefone}
  token={token}
  statusCliente={cliente.statusCliente}
  notificando={notificandoId === cliente.id}
  subscription={cliente.subscription}
  diaVencimento={cliente.diaVencimento}
  valorMensalidade={cliente.valorMensalidade}
  onNotificar={() => enviarAlertaManual(cliente.id, cliente.nome)}
  onEditar={() => {
    setEditandoId(cliente.id)
    setFormEdicao(cliente)
  }}
  onRemover={() => removerCliente(cliente.id, cliente.nome)}
  onReativarAssinatura={buscarClientes}
  onReenviarAcesso={buscarClientes}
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
              <span className="text-base font-bold text-gray-600">
                Pág {paginaAtual} de {totalPaginas}
              </span>
              <button disabled={paginaAtual === totalPaginas} onClick={() => setPaginaAtual((p) => p + 1)} className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors">
                Próxima
              </button>
            </div>
          )}
        </>
      )}

      {/* ============ MODAL: HISTÓRICO DE COBRANÇAS ============ */}
      {historicoCliente && (
        <HistoricoCobrancasModal
          clienteId={historicoCliente.id}
          clienteNome={historicoCliente.nome}
          token={token}
          onClose={() => setHistoricoCliente(null)}
        />
      )}

     {/* ============ MODAL: CONVITE VIA WHATSAPP ============ */}
      {conviteAberto && (
  <ConviteWhatsAppModal
    nome={conviteAberto.nome}
    telefone={conviteAberto.telefone}
    matricula={conviteAberto.matricula}
    tokenAcesso={conviteAberto.tokenAcesso}
    onClose={() => setConviteAberto(null)}
  />
)}
    </div>
  )
}
