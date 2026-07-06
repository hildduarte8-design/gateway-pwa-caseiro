import { useState, useEffect } from 'react'
import EmptyState from '../components/EmptyState'

interface ClienteAdmin {
  id: number
  nome: string
  telefone: string
  servicoContratado: string | null
  diaVencimento: number | null
  subscription: string
  email: string | null
  usuarioId: number | null
}

interface AnalyticsStats {
  totalEmitido: number
  totalRecebido: number
  percentualRecebido: number
  taxaInadimplencia: number
}

// 👉 Nova interface para os logs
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

  // 👉 Estados para as Abas e Logs de Auditoria
  const [abaAtiva, setAbaAtiva] = useState<'clientes' | 'auditoria'>('clientes')
  const [logs, setLogs] = useState<LogAuditoria[]>([])
  const [carregandoLogs, setCarregandoLogs] = useState(false)

  // Estados para Busca e Paginação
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
  })
  const [criandoConta, setCriandoConta] = useState(false)

  const token = localStorage.getItem('token')

  // Filtragem por nome, email ou telefone + paginação (5 por página)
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

  const buscarClientes = async () => {
    setCarregando(true)
    setErro('')
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) {
        throw new Error('Falha ao carregar clientes')
      }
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
      console.error('Erro ao buscar dados do analytics:', err)
    }
  }

  // 👉 Função para buscar os logs do backend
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

  useEffect(() => {
    buscarClientes()
    buscarAnalytics()
  }, [])

  // 👉 Atualiza os logs sempre que a aba de auditoria for clicada
  useEffect(() => {
    if (abaAtiva === 'auditoria') {
      buscarLogsAuditoria()
    }
  }, [abaAtiva])

  const iniciarEdicao = (cliente: ClienteAdmin) => {
    setEditandoId(cliente.id)
    setFormEdicao({
      nome: cliente.nome,
      telefone: cliente.telefone,
      servicoContratado: cliente.servicoContratado || '',
      diaVencimento: cliente.diaVencimento || undefined,
    })
    setMensagem(null)
  }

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
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Erro ao salvar')
      }
      setMensagem({ tipo: 'sucesso', texto: 'Cliente atualizado com sucesso!' })
      setEditandoId(null)
      buscarClientes()
      buscarAnalytics()
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err.message || 'Erro ao salvar alterações.' })
    } finally {
      setSalvando(false)
    }
  }

  const removerCliente = async (clienteId: number, nome: string) => {
    const confirmado = window.confirm(`Tem certeza que deseja remover "${nome}"? Essa ação não pode ser desfeita.`)
    if (!confirmado) return

    setMensagem(null)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Erro ao remover')
      }
      setMensagem({ tipo: 'sucesso', texto: `Cliente "${nome}" removido.` })
      buscarClientes()
      buscarAnalytics()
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
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Erro ao notificar')
      }
      setMensagem({ tipo: 'sucesso', texto: `Alerta enviado para ${nome}.` })
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err.message || 'Erro ao enviar alerta.' })
    } finally {
      setNotificandoId(null)
    }
  }

  const handleCriarConta = async (e: React.FormEvent) => {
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
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.message || 'Erro ao criar conta')
      }
      setMensagem({ tipo: 'sucesso', texto: `Conta de "${novaContaForm.nome}" criada com sucesso!` })
      setNovaContaForm({ nome: '', telefone: '', servicoContratado: '', diaVencimento: '', email: '', senha: '' })
      setMostrarFormNovaConta(false)
      buscarClientes()
      buscarAnalytics()
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err.message || 'Erro ao criar conta.' })
    } finally {
      setCriandoConta(false)
    }
  }

  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-6 md:p-8 shadow-sm border border-gray-100 dark:border-slate-800 transition-colors">
      
      {/* 👉 CABEÇALHO E ABAS */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
        <div className="flex gap-4">
          <button 
            onClick={() => setAbaAtiva('clientes')} 
            className={`text-xl font-bold pb-2 transition-all ${abaAtiva === 'clientes' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600' : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'}`}
          >
            👑 Clientes
          </button>
          <button 
            onClick={() => setAbaAtiva('auditoria')} 
            className={`text-xl font-bold pb-2 transition-all ${abaAtiva === 'auditoria' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600' : 'text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300'}`}
          >
            📜 Auditoria
          </button>
        </div>
        
        {abaAtiva === 'clientes' && (
          <button
            onClick={() => setMostrarFormNovaConta(!mostrarFormNovaConta)}
            className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
          >
            {mostrarFormNovaConta ? '✕ Cancelar' : '+ Criar nova conta'}
          </button>
        )}
      </div>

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

      {/* ========================================= */}
      {/* CONTEÚDO DA ABA 1: CLIENTES */}
      {/* ========================================= */}
      {abaAtiva === 'clientes' && (
        <>
          {mostrarFormNovaConta && (
            <form onSubmit={handleCriarConta} className="mb-6 p-4 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-200 dark:border-indigo-800/50 rounded-lg space-y-3 transition-colors">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Nome</label>
                  <input
                    required
                    value={novaContaForm.nome}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, nome: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Telefone</label>
                  <input
                    value={novaContaForm.telefone}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, telefone: e.target.value })}
                    placeholder="5511999999999"
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors placeholder-gray-400 dark:placeholder-gray-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Serviço Contratado</label>
                  <input
                    value={novaContaForm.servicoContratado}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, servicoContratado: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Dia do Vencimento</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={novaContaForm.diaVencimento}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, diaVencimento: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Email de Login</label>
                  <input
                    type="email"
                    required
                    value={novaContaForm.email}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, email: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Senha</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={novaContaForm.senha}
                    onChange={(e) => setNovaContaForm({ ...novaContaForm, senha: e.target.value })}
                    className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={criandoConta}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition disabled:opacity-50"
              >
                {criandoConta ? 'Criando...' : 'Criar Conta'}
              </button>
            </form>
          )}

          {!carregando && !erro && clientes.length > 0 && (
            <div className="mb-6">
              <input
                type="text"
                placeholder="🔍 Buscar cliente por nome, email ou telefone..."
                className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:border-indigo-500 outline-none transition-all text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
                value={filtroBusca}
                onChange={(e) => {
                  setFiltroBusca(e.target.value)
                  setPaginaAtual(1)
                }}
              />
            </div>
          )}

          {carregando ? (
            <p className="text-gray-500 dark:text-gray-400 transition-colors">Carregando clientes...</p>
          ) : erro ? (
            <p className="text-red-600 dark:text-red-400 transition-colors">{erro}</p>
          ) : clientes.length === 0 ? (
            <EmptyState
              icone="👥"
              titulo="Nenhum cliente cadastrado ainda"
              subtitulo='Use o botão "+ Criar nova conta" acima para cadastrar o primeiro.'
            />
          ) : clientesFiltrados.length === 0 ? (
            <EmptyState
              icone="🔍"
              titulo="Nenhum cliente encontrado"
              subtitulo="Tente buscar por outro nome, email ou telefone."
            />
          ) : (
            <>
              <div className="space-y-4">
                {clientesPaginados.map((cliente) => (
                  <div key={cliente.id} className="border-2 border-gray-100 dark:border-slate-800 rounded-lg p-4 transition-colors">
                    {editandoId === cliente.id ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Nome</label>
                            <input
                              value={formEdicao.nome || ''}
                              onChange={(e) => setFormEdicao({ ...formEdicao, nome: e.target.value })}
                              className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Telefone</label>
                            <input
                              value={formEdicao.telefone || ''}
                              onChange={(e) => setFormEdicao({ ...formEdicao, telefone: e.target.value })}
                              placeholder="5511999999999"
                              className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors placeholder-gray-400 dark:placeholder-gray-600"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Serviço Contratado</label>
                            <input
                              value={formEdicao.servicoContratado || ''}
                              onChange={(e) => setFormEdicao({ ...formEdicao, servicoContratado: e.target.value })}
                              className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1 transition-colors">Dia do Vencimento</label>
                            <input
                              type="number"
                              min={1}
                              max={31}
                              value={formEdicao.diaVencimento ?? ''}
                              onChange={(e) => setFormEdicao({ ...formEdicao, diaVencimento: e.target.value ? parseInt(e.target.value) : undefined })}
                              className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-sm focus:border-indigo-500 focus:outline-none transition-colors"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => salvarEdicao(cliente.id)}
                            disabled={salvando}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition disabled:opacity-50"
                          >
                            {salvando ? 'Salvando...' : 'Salvar'}
                          </button>
                          <button
                            onClick={cancelarEdicao}
                            disabled={salvando}
                            className="bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                          <p className="font-bold text-gray-800 dark:text-white transition-colors">{cliente.nome}</p>
                          <p className="text-sm text-gray-500 dark:text-gray-400 transition-colors">{cliente.email || 'sem login associado'}</p>
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-gray-600 dark:text-gray-400 transition-colors">
                            <span>📱 {cliente.telefone || '—'}</span>
                            <span>💼 {cliente.servicoContratado || '—'}</span>
                            <span>📅 Vence dia {cliente.diaVencimento || '—'}</span>
                          </div>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          <button
                            onClick={() => enviarAlertaManual(cliente.id, cliente.nome)}
                            disabled={notificandoId === cliente.id}
                            className="bg-blue-50 dark:bg-blue-900/30 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-400 text-xs font-semibold px-3 py-2 rounded-lg transition-colors disabled:opacity-50"
                          >
                            {notificandoId === cliente.id ? '⏳ Enviando...' : '🔔 Notificar'}
                          </button>
                          <button
                            onClick={() => iniciarEdicao(cliente)}
                            className="bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-400 text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
                          >
                            ✏️ Editar
                          </button>
                          <button
                            onClick={() => removerCliente(cliente.id, cliente.nome)}
                            className="bg-red-50 dark:bg-red-900/30 hover:bg-red-100 dark:hover:bg-red-900/50 text-red-700 dark:text-red-400 text-xs font-semibold px-3 py-2 rounded-lg transition-colors"
                          >
                            🗑️ Remover
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {totalPaginas > 1 && (
                <div className="flex justify-center items-center gap-3 mt-8">
                  <button
                    disabled={paginaAtual === 1}
                    onClick={() => setPaginaAtual((p) => p - 1)}
                    className="px-4 py-2 bg-indigo-50 dark:bg-slate-800 rounded-lg disabled:opacity-50 text-indigo-600 dark:text-indigo-400 text-sm font-semibold transition-colors"
                  >
                    Anterior
                  </button>
                  <span className="text-sm font-bold text-gray-600 dark:text-gray-400">
                    Pág {paginaAtual} de {totalPaginas}
                  </span>
                  <button
                    disabled={paginaAtual === totalPaginas}
                    onClick={() => setPaginaAtual((p) => p + 1)}
                    className="px-4 py-2 bg-indigo-50 dark:bg-slate-800 rounded-lg disabled:opacity-50 text-indigo-600 dark:text-indigo-400 text-sm font-semibold transition-colors"
                  >
                    Próxima
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ========================================= */}
      {/* CONTEÚDO DA ABA 2: LOGS DE AUDITORIA */}
      {/* ========================================= */}
      {abaAtiva === 'auditoria' && (
        <div className="mt-4">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">Histórico de Operações</h3>
            <button 
              onClick={buscarLogsAuditoria} 
              className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg transition-colors hover:bg-indigo-100 dark:hover:bg-slate-700"
            >
              🔄 Atualizar Logs
            </button>
          </div>

          {carregandoLogs ? (
            <p className="text-gray-500 dark:text-gray-400">Carregando logs de auditoria...</p>
          ) : logs.length === 0 ? (
            <EmptyState 
              icone="📜" 
              titulo="Nenhuma atividade gravada" 
              subtitulo="As modificações feitas por administradores aparecerão listadas aqui." 
            />
          ) : (
            <div className="overflow-x-auto border-2 border-gray-100 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-slate-800/60 text-gray-500 dark:text-gray-400 border-b border-gray-100 dark:border-slate-800">
                    <th className="p-3 font-bold">Data/Hora</th>
                    <th className="p-3 font-bold">Ação</th>
                    <th className="p-3 font-bold">Usuário</th>
                    <th className="p-3 font-bold">Descrição</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800/60 text-gray-700 dark:text-gray-300 font-mono text-xs">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="p-3 whitespace-nowrap text-gray-500 dark:text-gray-400">
                        {new Date(log.criadoEm).toLocaleString('pt-BR')}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded-md font-bold ${
                          log.acao.startsWith('CRIAR') ? 'bg-green-100 text-green-800 dark:bg-green-950/40 dark:text-green-400' :
                          log.acao.startsWith('REMOVER') ? 'bg-red-100 text-red-800 dark:bg-red-950/40 dark:text-red-400' :
                          log.acao.startsWith('LIQUIDACAO') ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400' :
                          'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-400'
                        }`}>
                          {log.acao}
                        </span>
                      </td>
                      <td className="p-3 whitespace-nowrap text-indigo-600 dark:text-indigo-400 font-bold">
                        {log.usuarioEmail || '🤖 SISTEMA'}
                      </td>
                      <td className="p-3 font-sans text-sm text-gray-600 dark:text-gray-400">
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
    </div>
  )
}
