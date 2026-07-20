import HistoricoCobrancasModal from '../components/HistoricoCobrancasModal'
import MenuAcoesCliente from '../components/MenuAcoesCliente'
import { useState, useEffect } from 'react'
import type { FormEvent } from 'react'
import EmptyState from '../components/EmptyState'
import { formatarCPF, formatarValor, formatarTelefone, limparFormato, converterValorParaBackend } from '../utils/formatters.js';

interface ClienteAdmin {
  id: number
  nome: string
  telefone: string
  servicoContratado: string | null
  diaVencimento: number | null
  subscription: string
  email: string | null
  usuarioId: number | null
  deletadoEm?: string | null
  asaasCustomerId?: string | null
  cpfCnpj?: string | null
  valorMensalidade?: number | null
  temCobrancaAtrasada?: boolean
}

interface AnalyticsStats {
  totalEmitido: number
  totalRecebido: number
  percentualRecebido: number
  taxaInadimplencia: number
}

interface LogAuditoria {
  id: number
  acao: string
  detalhes: string
  criadoEm: string
  usuarioEmail: string | null
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function AdminPage() {
  const [clientes, setClientes] = useState<ClienteAdmin[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [formEdicao, setFormEdicao] = useState<Partial<ClienteAdmin>>({})
  const [salvando, setSalvando] = useState(false)
  const [notificandoId, setNotificandoId] = useState<number | null>(null)
  const [mensagem, setMensagem] = useState<{ tipo: 'erro' | 'sucesso'; texto: string } | null>(null)
  const [logs, setLogs] = useState<LogAuditoria[]>([])
  const [carregandoLogs, setCarregandoLogs] = useState(false)
  const [abaAtiva, setAbaAtiva] = useState<'clientes' | 'auditoria' | 'desativados'>('clientes')
  const [clientesDesativados, setClientesDesativados] = useState<ClienteAdmin[]>([])
  const [carregandoDesativados, setCarregandoDesativados] = useState(false)
  const [reativandoId, setReativandoId] = useState<number | null>(null)
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 5
  const [stats, setStats] = useState<AnalyticsStats>({
    totalEmitido: 0,
    totalRecebido: 0,
    percentualRecebido: 0,
    taxaInadimplencia: 0
  })

  const [mostrarFormNovaConta, setMostrarFormNovaConta] = useState(false)
  const [novaContaForm, setNovaContaForm] = useState({
    nome: '', telefone: '', servicoContratado: '', diaVencimento: '', email: '', senha: '',
    cpfCnpj: '', valorMensalidade: '', // 👈 NOVOS CAMPOS — usados para criar assinatura recorrente no Asaas
  })
  const [criandoConta, setCriandoConta] = useState(false)
  const [historicoCliente, setHistoricoCliente] = useState<{ id: number; nome: string } | null>(null)

  const token = localStorage.getItem('token')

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

  // ============ BUSCA DE DADOS ============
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

  const buscarAnalytics = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.ok) {
        const data = await response.json()
        setStats(data.data)
      }
    } catch (err) {
      console.error('Erro ao buscar analytics:', err)
    }
  }

  const buscarLogsAuditoria = async () => {
    setCarregandoLogs(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/logs`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setLogs(data.data || [])
      }
    } catch (err) {
      console.error('Erro ao buscar logs:', err)
    } finally {
      setCarregandoLogs(false)
    }
  }

  const buscarClientesDesativados = async () => {
    setCarregandoDesativados(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/clientes-desativados`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setClientesDesativados(data.data || [])
      }
    } catch (err) {
      console.error('Erro ao buscar desativados:', err)
    } finally {
      setCarregandoDesativados(false)
    }
  }

  // ============ AÇÕES DE CLIENTES ============
  const reativarCliente = async (clienteId: number, nome: string) => {
    setReativandoId(clienteId)
    setMensagem(null)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}/reativar`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      })

      // 🔧 Verifica status ANTES de fazer .json()
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || 'Erro ao reativar')
      }

      await response.json()
      setMensagem({ tipo: 'sucesso', texto: `Cliente "${nome}" reativado com sucesso!` })
      await buscarClientesDesativados()
      await buscarClientes()
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err.message || 'Erro ao reativar cliente.' })
    } finally {
      setReativandoId(null)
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
      setMensagem({ tipo: 'sucesso', texto: 'Relatório baixado com sucesso!' })
    } catch (err) {
      setMensagem({ tipo: 'erro', texto: 'Erro ao baixar relatório.' })
    }
  }

  useEffect(() => {
    buscarClientes()
    buscarAnalytics()
  }, [])

  useEffect(() => {
    if (abaAtiva === 'auditoria') {
      buscarLogsAuditoria()
    }
  }, [abaAtiva])

  useEffect(() => {
    if (abaAtiva === 'desativados') {
      buscarClientesDesativados()
    }
  }, [abaAtiva])

  const cancelarEdicao = () => {
    setEditandoId(null)
    setFormEdicao({})
  }

  const salvarEdicao = async (clienteId: number) => {
    setSalvando(true)
    setMensagem(null)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formEdicao),
      })

      // 🔧 Verifica status ANTES de fazer .json()
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || 'Erro ao salvar')
      }

      await response.json()
      setMensagem({ tipo: 'sucesso', texto: 'Cliente atualizado com sucesso!' })
      setEditandoId(null)

      // 👇 Recarrega a lista inteira, e o asaasCustomerId fica atualizado no state
      await buscarClientes()
      await buscarAnalytics()
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err.message || 'Erro ao salvar alterações.' })
    } finally {
      setSalvando(false)
    }
  }

  const removerCliente = async (clienteId: number, nome: string) => {
    const confirmado = window.confirm(`Tem certeza que deseja remover "${nome}"? O cliente será desativado e poderá ser reativado depois na aba "Desativados".`)
    if (!confirmado) return
    setMensagem(null)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })

      // 🔧 Verifica status ANTES de fazer .json()
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || 'Erro ao remover')
      }

      await response.json()
      setMensagem({ tipo: 'sucesso', texto: `Cliente "${nome}" removido.` })
      await buscarClientes()
      await buscarAnalytics()
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err.message || 'Erro ao remover cliente.' })
    }
  }

  const enviarAlertaManual = async (clienteId: number, nome: string) => {
    setNotificandoId(clienteId)
    setMensagem(null)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/notificar/${clienteId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })

      // 🔧 Verifica status ANTES de fazer .json()
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(errorText || 'Erro ao notificar')
      }

      await response.json()
      setMensagem({ tipo: 'sucesso', texto: `Alerta enviado para ${nome}.` })
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err.message || 'Erro ao enviar alerta.' })
    } finally {
      setNotificandoId(null)
    }
  }

  const handleCriarConta = async (e: FormEvent) => {
    e.preventDefault()
    setCriandoConta(true)
    setMensagem(null)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(novaContaForm),
      })

      // 🔧 Verifica status ANTES de fazer .json()
      // Isso evita "Unexpected end of JSON input" quando o backend retorna erro/HTML
      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Erro ao criar cliente (${response.status}): ${errorText}`)
      }

      const data = await response.json()

      // 👇 Avisa o gestor se o cliente foi criado mas a assinatura Asaas falhou
      if (data.data?.asaas?.erro) {
        setMensagem({
          tipo: 'erro',
          texto: `Cliente "${novaContaForm.nome}" criado, mas a assinatura no Asaas falhou: ${data.data.asaas.erro}`
        })
      } else if (data.data?.asaas) {
        setMensagem({ tipo: 'sucesso', texto: `Conta de "${novaContaForm.nome}" criada com assinatura recorrente no Asaas!` })
      } else {
        setMensagem({ tipo: 'sucesso', texto: `Conta de "${novaContaForm.nome}" criada com sucesso!` })
      }

      setNovaContaForm({ nome: '', telefone: '', servicoContratado: '', diaVencimento: '', email: '', senha: '', cpfCnpj: '', valorMensalidade: '' })
      setMostrarFormNovaConta(false)
      await buscarClientes()
      await buscarAnalytics()
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err.message || 'Erro ao criar conta.' })
    } finally {
      setCriandoConta(false)
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-6 md:p-8 shadow-sm border border-gray-100 dark:border-slate-800 transition-colors">
      {/* ============ CABEÇALHO COM ABAS ============ */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
        <div className="flex gap-4">
          <button
            onClick={() => setAbaAtiva('clientes')}
            className={`text-xl font-bold pb-2 transition-all ${
              abaAtiva === 'clientes'
                ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
                : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
            }`}
          >
            Clientes
          </button>
          <button
            onClick={() => setAbaAtiva('auditoria')}
            className={`text-xl font-bold pb-2 transition-all ${
              abaAtiva === 'auditoria'
                ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
                : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
            }`}
          >
            Auditoria
          </button>
          <button
            onClick={() => setAbaAtiva('desativados')}
            className={`text-xl font-bold pb-2 transition-all ${
              abaAtiva === 'desativados'
                ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600'
                : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'
            }`}
          >
            Desativados
          </button>
        </div>

        <div className="flex items-center gap-4">
          {abaAtiva === 'clientes' && (
            <button
              onClick={handleExportarCSV}
              className="text-sm font-semibold text-emerald-600 dark:text-emerald-400 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors"
            >
              Exportar CSV
            </button>
          )}
          {abaAtiva === 'clientes' && (
            <button
              onClick={() => setMostrarFormNovaConta(!mostrarFormNovaConta)}
              className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
            >
              {mostrarFormNovaConta ? 'Cancelar' : '+ Criar nova conta'}
            </button>
          )}
        </div>
      </div>

      {/* ============ MINI-ANALYTICS ============ */}
      <div className="mb-8 p-5 bg-slate-50 dark:bg-slate-800/40 border border-gray-100 dark:border-slate-800 rounded-2xl transition-colors">
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wide mb-4">Desempenho Financeiro (Mês Atual)</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <div className="bg-white dark:bg-slate-800/60 p-4 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Faturamento Emitido</p>
            <p className="text-xl font-black text-gray-800 dark:text-white">
              R$ {stats.totalEmitido.toFixed(2).replace('.', ',')}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800/60 p-4 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Total Recebido</p>
            <p className="text-xl font-black text-green-600 dark:text-green-400">
              R$ {stats.totalRecebido.toFixed(2).replace('.', ',')}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-800/60 p-4 rounded-xl border border-gray-100 dark:border-slate-800 shadow-sm">
            <p className="text-xs text-gray-500 dark:text-gray-400 mb-0.5">Taxa de Inadimplência</p>
            <p className="text-xl font-black text-red-600 dark:text-red-400">
              {stats.taxaInadimplencia}%
            </p>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center text-xs font-bold text-gray-500 dark:text-gray-400 mb-1.5">
            <span>Progresso de Arrecadação</span>
            <span className="text-indigo-600 dark:text-indigo-400">{stats.percentualRecebido}% recebido</span>
          </div>
          <div className="w-full h-3 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden transition-colors">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all duration-500"
              style={{ width: `${stats.percentualRecebido}%` }}
            />
          </div>
        </div>
      </div>

      {/* ============ MENSAGENS ============ */}
      {mensagem && (
        <div
          className={`mb-4 px-4 py-2 rounded-lg text-sm border-2 transition-colors ${
            mensagem.tipo === 'erro'
              ? 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-800 text-red-800 dark:text-red-300'
              : 'bg-green-100 dark:bg-green-900/30 border-green-300 dark:border-green-800 text-green-800 dark:text-green-300'
          }`}
        >
          {mensagem.texto}
        </div>
      )}

      {/* ============ ABA 1: CLIENTES ============ */}
      {abaAtiva === 'clientes' && (
        <>
          {mostrarFormNovaConta && (
            <form onSubmit={handleCriarConta} className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-200 dark:border-indigo-800/50 rounded-lg space-y-3 transition-colors">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Nome</label>
                  <input
                    required
                    value={novaContaForm.nome}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, nome: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Telefone</label>
                  <input
                    value={novaContaForm.telefone}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, telefone: e.target.value })}
                    placeholder="5511999999999"
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Serviço</label>
                  <input
                    value={novaContaForm.servicoContratado}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, servicoContratado: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Dia Vencimento</label>
                  <input
                    type="number"
                    min={1}
                    max={28}
                    value={novaContaForm.diaVencimento}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, diaVencimento: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* 👇 NOVO: CPF/CNPJ — necessário para o Asaas criar o customer */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">CPF/CNPJ</label>
                  <input
                    value={novaContaForm.cpfCnpj}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, cpfCnpj: e.target.value })}
                    placeholder="Somente números"
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {/* 👇 NOVO: Valor da mensalidade — necessário para criar a assinatura recorrente */}
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Valor Mensalidade (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={novaContaForm.valorMensalidade}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, valorMensalidade: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={novaContaForm.email}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, email: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1">Senha</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={novaContaForm.senha}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, senha: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Preenchendo CPF/CNPJ, Valor Mensalidade e Dia de Vencimento, o sistema cria automaticamente uma assinatura recorrente no Asaas para este cliente.
              </p>
              <button type="submit" disabled={criandoConta} className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition disabled:opacity-50">
                {criandoConta ? 'Criando...' : 'Criar Conta'}
              </button>
            </form>
          )}

          {!carregando && !erro && clientes.length > 0 && (
            <div className="mb-6">
              <input
                type="text"
                placeholder="Buscar por nome, email ou telefone..."
                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:border-indigo-500 outline-none transition-all text-gray-900 dark:text-white"
                value={filtroBusca}
                onChange={(e) => {
                  setFiltroBusca(e.target.value)
                  setPaginaAtual(1)
                }}
              />
            </div>
          )}

          {carregando ? (
            <p className="text-gray-500">Carregando...</p>
          ) : erro ? (
            <p className="text-red-600">{erro}</p>
          ) : clientes.length === 0 ? (
            <EmptyState icone="👥" titulo="Nenhum cliente" subtitulo='Use "+ Criar nova conta"' />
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
                            className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm"
                          />
                          <input
                            value={formEdicao.telefone || ''}
                            onChange={(e) => setFormEdicao({ ...formEdicao, telefone: e.target.value })}
                            className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm"
                          />
                          <input
                            value={formEdicao.servicoContratado || ''}
                            onChange={(e) => setFormEdicao({ ...formEdicao, servicoContratado: e.target.value })}
                            className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm"
                          />
                          <input
                            type="number"
                            min={1}
                            max={28}
                            value={formEdicao.diaVencimento ?? ''}
                            onChange={(e) => setFormEdicao({ ...formEdicao, diaVencimento: e.target.value ? parseInt(e.target.value) : undefined })}
                            className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm"
                          />
                          <input
                            value={formEdicao.cpfCnpj || ''}
                            onChange={(e) => setFormEdicao({ ...formEdicao, cpfCnpj: e.target.value })}
                            placeholder="CPF/CNPJ"
                            className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm"
                          />
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={formEdicao.valorMensalidade ?? ''}
                            onChange={(e) => setFormEdicao({ ...formEdicao, valorMensalidade: e.target.value ? parseFloat(e.target.value) : undefined })}
                            placeholder="Valor Mensalidade (R$)"
                            className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm"
                          />
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Alterar CPF/CNPJ, valor ou dia de vencimento atualiza automaticamente a assinatura no Asaas.
                        </p>
                        <div className="flex gap-2">
                          <button onClick={() => salvarEdicao(cliente.id)} disabled={salvando} className="bg-indigo-600 text-white text-sm font-semibold px-4 py-2 rounded-lg">
                            {salvando ? 'Salvando...' : 'Salvar'}
                          </button>
                          <button onClick={cancelarEdicao} className="bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-sm px-4 py-2 rounded-lg">
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-bold text-gray-800 dark:text-white">{cliente.nome}</p>
                            {!cliente.asaasCustomerId && (
                              <span title="Sem assinatura configurada no Asaas" className="text-xs">🧾⚠️</span>
                            )}
                            {cliente.temCobrancaAtrasada && (
                              <span title="Cliente com cobrança atrasada" className="text-xs">🔴</span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500">{cliente.email}</p>
                          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                            <span>{cliente.telefone || '—'}</span>
                            <span className="ml-4">{cliente.servicoContratado || '—'}</span>
                            <span className="ml-4">Dia {cliente.diaVencimento || '—'}</span>
                          </div>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          {/* Botão de Histórico de Cobranças */}
                          <button
                            onClick={() => setHistoricoCliente({ id: cliente.id, nome: cliente.nome })}
                            className="bg-amber-50 text-amber-700 text-xs font-semibold px-3 py-2 rounded-lg hover:bg-amber-100 transition-colors"
                          >
                            📄 Cobranças
                          </button>

                          {/* Menu de 3 pontinhos: Notificar, WhatsApp, Editar, Remover */}
                          <MenuAcoesCliente
                            clienteId={cliente.id}
                            clienteNome={cliente.nome}
                            telefone={cliente.telefone}
                            token={token || ''}
                            notificando={notificandoId === cliente.id}
                            subscription={cliente.subscription}
                            diaVencimento={cliente.diaVencimento}
                            onNotificar={() => enviarAlertaManual(cliente.id, cliente.nome)}
                            onEditar={() => {
                              setEditandoId(cliente.id)
                              setFormEdicao(cliente)
                            }}
                            onRemover={() => removerCliente(cliente.id, cliente.nome)}
                            onReativarAssinatura={buscarClientes}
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
                  <span className="text-sm font-bold text-gray-600">
                    Pág {paginaAtual} de {totalPaginas}
                  </span>
                  <button disabled={paginaAtual === totalPaginas} onClick={() => setPaginaAtual((p) => p + 1)} className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors">
                    Próxima
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ============ ABA 2: AUDITORIA ============ */}
      {abaAtiva === 'auditoria' && (
        <div className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">Histórico de Operações</h3>
            <button onClick={buscarLogsAuditoria} className="text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors">
              Atualizar
            </button>
          </div>

          {carregandoLogs ? (
            <p className="text-gray-500">Carregando logs...</p>
          ) : logs.length === 0 ? (
            <EmptyState icone="📜" titulo="Nenhuma atividade" subtitulo="Modificações aparecerão aqui." />
          ) : (
            <div className="overflow-x-auto border-2 border-gray-100 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-slate-800/60 text-gray-600 dark:text-gray-400 border-b">
                    <th className="p-3 font-bold">Data/Hora</th>
                    <th className="p-3 font-bold">Ação</th>
                    <th className="p-3 font-bold">Usuário</th>
                    <th className="p-3 font-bold">Descrição</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-gray-700 dark:text-gray-300">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30">
                      <td className="p-3 text-gray-500 text-xs">
                        {new Date(log.criadoEm).toLocaleString('pt-BR')}
                      </td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                          log.acao.includes('CRIAR') ? 'bg-green-100 text-green-800' :
                          log.acao.includes('REMOVER') ? 'bg-red-100 text-red-800' :
                          log.acao.includes('LIQUIDACAO') ? 'bg-emerald-100 text-emerald-800' :
                          'bg-blue-100 text-blue-800'
                        }`}>
                          {log.acao}
                        </span>
                      </td>
                      <td className="p-3 text-indigo-600 dark:text-indigo-400 font-bold text-xs">
                        {log.usuarioEmail || 'SISTEMA'}
                      </td>
                      <td className="p-3 text-xs text-gray-600 dark:text-gray-400">
                        {log.detalhes}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ============ ABA 3: DESATIVADOS ============ */}
      {abaAtiva === 'desativados' && (
        <div className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">Clientes Desativados</h3>
            <button onClick={buscarClientesDesativados} className="text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors">
              Atualizar
            </button>
          </div>

          {carregandoDesativados ? (
            <p className="text-gray-500">Carregando...</p>
          ) : clientesDesativados.length === 0 ? (
            <EmptyState icone="✅" titulo="Nenhum cliente desativado" subtitulo="Clientes removidos aparecerão aqui." />
          ) : (
            <div className="space-y-4">
              {clientesDesativados.map((cliente) => (
                <div key={cliente.id} className="border-2 border-gray-100 dark:border-slate-800 rounded-lg p-4 bg-gray-50 dark:bg-slate-800/40">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                      <p className="font-bold text-gray-800 dark:text-white">{cliente.nome}</p>
                      <p className="text-sm text-gray-500">{cliente.email}</p>
                      <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                        <span>{cliente.telefone || '—'}</span>
                        <span className="ml-4">{cliente.servicoContratado || '—'}</span>
                        {cliente.deletadoEm && (
                          <span className="ml-4 text-red-500 dark:text-red-400">
                            Desativado em {new Date(cliente.deletadoEm).toLocaleDateString('pt-BR')}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <button
                        onClick={() => reativarCliente(cliente.id, cliente.nome)}
                        disabled={reativandoId === cliente.id}
                        className="bg-green-50 text-green-700 text-xs font-semibold px-3 py-2 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50"
                      >
                        {reativandoId === cliente.id ? 'Reativando...' : '↩️ Reativar'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============ MODAL: HISTÓRICO DE COBRANÇAS ============ */}
      {historicoCliente && (
        <HistoricoCobrancasModal
          clienteId={historicoCliente.id}
          clienteNome={historicoCliente.nome}
          token={token || ''}
          onClose={() => setHistoricoCliente(null)}
        />
      )}
    </div>
  )
}
