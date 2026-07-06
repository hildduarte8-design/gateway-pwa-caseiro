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

  // 👉 Estado para armazenar os dados do Mini-Analytics
  const [stats, setStats] = useState<AnalyticsStats>({
    totalEmitido: 0,
    totalRecebido: 0,
    percentualRecebido: 0,
    taxaInadimplencia: 0
  })

  // 👉 Estado do formulário de criar nova conta
  const [mostrarFormNovaConta, setMostrarFormNovaConta] = useState(false)
  const [novaContaForm, setNovaContaForm] = useState({
    nome: '', telefone: '', servicoContratado: '', diaVencimento: '', email: '', senha: '',
  })
  const [criandoConta, setCriandoConta] = useState(false)

  const token = localStorage.getItem('token')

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

  // 👉 Função para buscar as métricas financeiras do mês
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

  useEffect(() => {
    buscarClientes()
    buscarAnalytics() // Dispara a busca financeira junto com os clientes
  }, [])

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
      setMensagem({ tipo: 'sucesso', texto: 'Cliente updated com sucesso!' })
      setEditandoId(null)
      buscarClientes()
      buscarAnalytics() // Recarrega se houver alteração de plano/vencimento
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
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white transition-colors">👑 Painel Admin</h2>
        <button
          onClick={() => setMostrarFormNovaConta(!mostrarFormNovaConta)}
          className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition-colors"
        >
          {mostrarFormNovaConta ? '✕ Cancelar' : '+ Criar nova conta'}
        </button>
      </div>

      {/* 👉 NOVO BLOCO VISUAL: MINI-ANALYTICS */}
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

        {/* Barra de Progresso */}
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
      ) : (
        <div className="space-y-4">
          {clientes.map((cliente) => (
            <div key={cliente.id} className="border-2 border-gray-100 dark:border-slate-800 rounded-lg p-4 transition-colors">
              {editandoId === cliente.id ? (
                // ---------- MODO EDIÇÃO ----------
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
                // ---------- MODO VISUALIZAÇÃO ----------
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
      )}
    </div>
  )
}
