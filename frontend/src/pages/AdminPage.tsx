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

  useEffect(() => {
    buscarClientes()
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
      setMensagem({ tipo: 'sucesso', texto: 'Cliente atualizado com sucesso!' })
      setEditandoId(null)
      buscarClientes()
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
    } catch (err: any) {
      setMensagem({ tipo: 'erro', texto: err.message || 'Erro ao criar conta.' })
    } finally {
      setCriandoConta(false)
    }
  }

  return (
    <div className="bg-white rounded-lg p-6 md:p-8 shadow-sm border border-gray-100">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-2">
        <h2 className="text-2xl font-bold text-gray-800">👑 Painel Admin</h2>
        <button
          onClick={() => setMostrarFormNovaConta(!mostrarFormNovaConta)}
          className="text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition"
        >
          {mostrarFormNovaConta ? '✕ Cancelar' : '+ Criar nova conta'}
        </button>
      </div>

      {mostrarFormNovaConta && (
        <form onSubmit={handleCriarConta} className="mb-6 p-4 bg-indigo-50 border-2 border-indigo-200 rounded-lg space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Nome</label>
              <input
                required
                value={novaContaForm.nome}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, nome: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Telefone</label>
              <input
                value={novaContaForm.telefone}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, telefone: e.target.value })}
                placeholder="5511999999999"
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Serviço Contratado</label>
              <input
                value={novaContaForm.servicoContratado}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, servicoContratado: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Dia do Vencimento</label>
              <input
                type="number"
                min={1}
                max={31}
                value={novaContaForm.diaVencimento}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, diaVencimento: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Email de Login</label>
              <input
                type="email"
                required
                value={novaContaForm.email}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, email: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1">Senha</label>
              <input
                type="password"
                required
                minLength={6}
                value={novaContaForm.senha}
                onChange={(e) => setNovaContaForm({ ...novaContaForm, senha: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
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
          className={`mb-4 px-4 py-2 rounded-lg text-sm border-2 ${
            mensagem.tipo === 'erro'
              ? 'bg-red-100 border-red-300 text-red-800'
              : 'bg-green-100 border-green-300 text-green-800'
          }`}
        >
          {mensagem.texto}
        </div>
      )}

      {carregando ? (
        <p className="text-gray-500">Carregando clientes...</p>
      ) : erro ? (
        <p className="text-red-600">{erro}</p>
      ) : clientes.length === 0 ? (
        <EmptyState
          icone="👥"
          titulo="Nenhum cliente cadastrado ainda"
          subtitulo='Use o botão "+ Criar nova conta" acima para cadastrar o primeiro.'
        />
      ) : (
        <div className="space-y-4">
          {clientes.map((cliente) => (
            <div key={cliente.id} className="border-2 border-gray-100 rounded-lg p-4">
              {editandoId === cliente.id ? (
                // ---------- MODO EDIÇÃO ----------
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Nome</label>
                      <input
                        value={formEdicao.nome || ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, nome: e.target.value })}
                        className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Telefone</label>
                      <input
                        value={formEdicao.telefone || ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, telefone: e.target.value })}
                        placeholder="5511999999999"
                        className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Serviço Contratado</label>
                      <input
                        value={formEdicao.servicoContratado || ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, servicoContratado: e.target.value })}
                        className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Dia do Vencimento</label>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={formEdicao.diaVencimento ?? ''}
                        onChange={(e) => setFormEdicao({ ...formEdicao, diaVencimento: e.target.value ? parseInt(e.target.value) : undefined })}
                        className="w-full px-3 py-2 border-2 border-gray-300 rounded-lg text-sm"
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
                      className="bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold px-4 py-2 rounded-lg transition"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : (
                // ---------- MODO VISUALIZAÇÃO ----------
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <p className="font-bold text-gray-800">{cliente.nome}</p>
                    <p className="text-sm text-gray-500">{cliente.email || 'sem login associado'}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs text-gray-600">
                      <span>📱 {cliente.telefone || '—'}</span>
                      <span>💼 {cliente.servicoContratado || '—'}</span>
                      <span>📅 Vence dia {cliente.diaVencimento || '—'}</span>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button
                      onClick={() => enviarAlertaManual(cliente.id, cliente.nome)}
                      disabled={notificandoId === cliente.id}
                      className="bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold px-3 py-2 rounded-lg transition disabled:opacity-50"
                    >
                      {notificandoId === cliente.id ? '⏳ Enviando...' : '🔔 Notificar'}
                    </button>
                    <button
                      onClick={() => iniciarEdicao(cliente)}
                      className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-2 rounded-lg transition"
                    >
                      ✏️ Editar
                    </button>
                    <button
                      onClick={() => removerCliente(cliente.id, cliente.nome)}
                      className="bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold px-3 py-2 rounded-lg transition"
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
