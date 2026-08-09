import { useState, useEffect, useMemo } from 'react'
import { useToast } from '../contexts/ToastContext'
import ReactDOM from 'react-dom';

// ============================================================
// ⚡ CACHE GLOBAL
// ============================================================
let cacheUsuarios: { data: any[]; timestamp: number } | null = null

interface TabUsuariosProps {
  token: string
  BACKEND_URL: string
}

export default function TabUsuarios({ token, BACKEND_URL }: TabUsuariosProps) {
  const { mostrarToast } = useToast()
  
  // Estados dos Dados
  const [usuarios, setUsuarios] = useState<any[]>(cacheUsuarios ? cacheUsuarios.data : [])
  const [carregando, setCarregando] = useState(!cacheUsuarios)
  const [atualizandoId, setAtualizandoId] = useState<number | null>(null)

  // Estados do Modal de Novo Colaborador
  const [modalAberto, setModalAberto] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [novoNome, setNovoNome] = useState('')
  const [novoEmail, setNovoEmail] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [novoRole, setNovoRole] = useState('suporte')

  // Estados da Paginação e Filtros
  const [busca, setBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  const carregarUsuarios = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao && cacheUsuarios && Date.now() - cacheUsuarios.timestamp < 5 * 60 * 1000) {
      setUsuarios(cacheUsuarios.data)
      setCarregando(false)
      return
    }

    setCarregando(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/usuarios`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.ok) {
        const result = await response.json()
        const dados = result.data || []
        
        cacheUsuarios = { data: dados, timestamp: Date.now() }
        setUsuarios(dados)
      } else {
        mostrarToast('Erro ao buscar usuários', 'erro')
      }
    } catch (error) {
      console.error('Erro na requisição de usuários:', error)
      mostrarToast('Falha na conexão ao carregar usuários', 'erro')
    } finally {
      setCarregando(false)
    }
  }

  const criarUsuario = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!novoNome || !novoEmail || !novaSenha) {
      mostrarToast('Preencha todos os campos obrigatórios', 'erro')
      return
    }

    setSalvando(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/usuarios`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          nome: novoNome,
          email: novoEmail,
          password: novaSenha,
          role: novoRole
        })
      })

      if (response.ok) {
        mostrarToast('Colaborador cadastrado com sucesso!', 'sucesso')
        setModalAberto(false)
        setNovoNome('')
        setNovoEmail('')
        setNovaSenha('')
        setNovoRole('suporte')
        cacheUsuarios = null
        carregarUsuarios(true)
      } else {
        const erro = await response.json()
        mostrarToast(erro.message || 'Erro ao cadastrar colaborador', 'erro')
      }
    } catch (error) {
      mostrarToast('Falha na conexão ao cadastrar colaborador', 'erro')
    } finally {
      setSalvando(false)
    }
  }

  const alterarCargo = async (id: number, novoCargo: string) => {
    setAtualizandoId(id)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/usuarios/${id}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ role: novoCargo })
      })

      if (response.ok) {
        mostrarToast('Cargo atualizado com sucesso!', 'sucesso')
        cacheUsuarios = null 
        carregarUsuarios(true)
      } else {
        const erro = await response.json()
        mostrarToast(erro.message || 'Erro ao atualizar cargo', 'erro')
      }
    } catch (error) {
      mostrarToast('Falha na conexão ao atualizar cargo', 'erro')
    } finally {
      setAtualizandoId(null)
    }
  }

  useEffect(() => {
    carregarUsuarios()
  }, [])

  // ============================================================
  // 🔍 FILTRO E PAGINAÇÃO
  // ============================================================
  // 🔍 FILTRO E PAGINAÇÃO (Isolando apenas a equipe e filtrando a busca)
  const usuariosFiltrados = useMemo(() => {
    return usuarios.filter(user => {
      const cargo = (user.role || '').toLowerCase()
      
      // 🔒 TRAVA DE SEGURANÇA: Oculta clientes ou quem não tem cargo administrativo
      const cargosPermitidos = ['admin', 'gestor', 'financeiro', 'suporte', 'atendente']
      if (!cargosPermitidos.includes(cargo)) {
        return false // Remove da lista de equipe se for cliente ou sem cargo
      }

      // Aplica a busca por texto
      const termo = busca.toLowerCase()
      const nome = (user.nome || '').toLowerCase()
      const email = (user.email || '').toLowerCase()
      return nome.includes(termo) || email.includes(termo) || cargo.includes(termo)
    })
  }, [usuarios, busca])

  const totalPaginas = Math.ceil(usuariosFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const usuariosPaginados = usuariosFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  useEffect(() => {
    setPaginaAtual(1)
  }, [busca, itensPorPagina])

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            🛡️ Equipe & Permissões
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Gerencie os colaboradores que possuem acesso administrativo ao painel.
          </p>
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => carregarUsuarios(true)}
            disabled={carregando}
            className="px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm disabled:opacity-50"
          >
            {carregando ? '⏳...' : '🔄 Atualizar'}
          </button>

          <button
            onClick={() => setModalAberto(true)}
            className="flex-1 sm:flex-none px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm cursor-pointer"
          >
            ➕ Novo Colaborador
          </button>
        </div>
      </div>

      {/* Barra de Ferramentas */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-800 p-4 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm">
        <div className="w-full sm:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <span className="text-gray-400">🔍</span>
          </div>
          <input
            type="text"
            placeholder="Buscar por nome, e-mail ou cargo..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg text-sm text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
          />
        </div>

        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 w-full sm:w-auto">
          <label htmlFor="itensPorPagina" className="whitespace-nowrap">Mostrar:</label>
          <select
            id="itensPorPagina"
            value={itensPorPagina}
            onChange={(e) => setItensPorPagina(Number(e.target.value))}
            className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg p-1.5 focus:ring-indigo-500 outline-none cursor-pointer"
          >
            <option value={10}>10</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Tabela */}
      <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto min-h-[300px]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-700">
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">ID</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Colaborador</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">E-mail</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Cargo Atual</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Gerenciar Cargo</th>
              </tr>
            </thead>
            <tbody>
              {carregando ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500">Carregando equipe...</td>
                </tr>
              ) : usuariosPaginados.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500 dark:text-gray-400">
                    Nenhum colaborador encontrado.
                  </td>
                </tr>
              ) : (
                usuariosPaginados.map((user) => (
                  <tr key={user.id} className="border-b border-gray-200 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="p-4 text-sm font-medium text-gray-900 dark:text-gray-300">
                      #{user.id}
                    </td>
                    <td className="p-4 text-sm text-gray-700 dark:text-gray-300 font-medium">
                      {user.nome || user.email.split('@')[0]}
                    </td>
                    <td className="p-4 text-sm text-gray-500 dark:text-gray-400">
                      {user.email}
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                        user.role === 'admin' ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400' :
                        user.role === 'gestor' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400' :
                        user.role === 'financeiro' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400' :
                        user.role === 'atendente' ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400' :
                        'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300'
                      }`}>
                        {user.role || 'Sem cargo'}
                      </span>
                    </td>
                    <td className="p-4">
                      <select
                        value={user.role || ''}
                        onChange={(e) => alterarCargo(user.id, e.target.value)}
                        disabled={atualizandoId === user.id}
                        className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 text-gray-700 dark:text-gray-300 text-sm rounded-lg focus:ring-indigo-500 focus:border-indigo-500 block p-2 disabled:opacity-50 cursor-pointer"
                      >
                        <option value="suporte">Suporte</option>
                        <option value="financeiro">Financeiro</option>
                        <option value="gestor">Gestor</option>
                        <option value="admin">Admin</option>
                        <option value="vendedor">Atendente</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Paginação */}
        {totalPaginas > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 gap-4">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Mostrando <span className="font-bold text-gray-900 dark:text-white">{indexInicio + 1}</span> até <span className="font-bold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, usuariosFiltrados.length)}</span> de <span className="font-bold text-gray-900 dark:text-white">{usuariosFiltrados.length}</span> colaboradores
            </span>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPaginaAtual(prev => Math.max(prev - 1, 1))}
                disabled={paginaAtual === 1}
                className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300"
              >
                Anterior
              </button>
              
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400 px-2">
                Página {paginaAtual} de {totalPaginas}
              </span>
              
              <button
                onClick={() => setPaginaAtual(prev => Math.min(prev + 1, totalPaginas))}
                disabled={paginaAtual === totalPaginas}
                className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ============ MODAL DE NOVO COLABORADOR ============ */}
     {/* ============ MODAL DE NOVO COLABORADOR (Via Portal) ============ */}
      {modalAberto && ReactDOM.createPortal(
        <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-gray-100 dark:border-slate-800">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                ➕ Adicionar Novo Colaborador
              </h3>
              <button 
                onClick={() => setModalAberto(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={criarUsuario} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-1">Nome Completo</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Ana Souza"
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-1">E-mail de Acesso</label>
                <input
                  type="email"
                  required
                  placeholder="colaborador@email.com"
                  value={novoEmail}
                  onChange={(e) => setNovoEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-1">Senha Inicial</label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-1">Cargo / Nível de Acesso</label>
                <select
                  value={novoRole}
                  onChange={(e) => setNovoRole(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
                >
                  <option value="suporte">Suporte</option>
                  <option value="financeiro">Financeiro</option>
                  <option value="gestor">Gestor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={salvando}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {salvando ? 'Salvando...' : 'Salvar Colaborador'}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
