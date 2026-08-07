import { useState, useEffect, useMemo } from 'react'
import { useToast } from '../contexts/ToastContext'

// ============================================================
// ⚡ CACHE GLOBAL (Fica fora da função para sobreviver à troca de abas)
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
  // 🔍 LÓGICA DE FILTRO E PAGINAÇÃO (Memoizada para performance)
  // ============================================================
  
  // 1. Filtra os usuários pela barra de busca
  const usuariosFiltrados = useMemo(() => {
    return usuarios.filter(user => {
      const termo = busca.toLowerCase()
      const nome = (user.nome || '').toLowerCase()
      const email = (user.email || '').toLowerCase()
      const cargo = (user.role || '').toLowerCase()
      return nome.includes(termo) || email.includes(termo) || cargo.includes(termo)
    })
  }, [usuarios, busca])

  // 2. Calcula os dados da página atual
  const totalPaginas = Math.ceil(usuariosFiltrados.length / itensPorPagina)
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const usuariosPaginados = usuariosFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  // Reseta para a página 1 sempre que a busca ou a quantidade por página mudar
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
            Gerencie quem tem acesso ao painel e defina seus níveis de permissão.
          </p>
        </div>
        
        <button
          onClick={() => carregarUsuarios(true)}
          disabled={carregando}
          className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm disabled:opacity-50"
        >
          {carregando ? '⏳ Carregando...' : '🔄 Atualizar Lista'}
        </button>
      </div>

      {/* Barra de Ferramentas (Busca e Paginação) */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-800 p-4 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm">
        
        {/* Input de Busca */}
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

        {/* Seletor de Itens por Página */}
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
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-700">
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">ID</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Usuário</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Email</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Cargo Atual</th>
                <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase">Ação</th>
              </tr>
            </thead>
            <tbody>
              {usuariosPaginados.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-500 dark:text-gray-400">
                    {carregando ? 'Buscando usuários...' : 'Nenhum usuário encontrado.'}
                  </td>
                </tr>
              ) : (
                usuariosPaginados.map((user) => (
                  <tr key={user.id} className="border-b border-gray-50 dark:border-slate-700/50 hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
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
                        <option value="" disabled>Alterar cargo...</option>
                        <option value="suporte">Suporte</option>
                        <option value="financeiro">Financeiro</option>
                        <option value="gestor">Gestor</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Controles de Paginação no Rodapé da Tabela */}
        {totalPaginas > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 gap-4">
            <span className="text-sm text-gray-600 dark:text-gray-400">
              Mostrando <span className="font-bold text-gray-900 dark:text-white">{indexInicio + 1}</span> até <span className="font-bold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, usuariosFiltrados.length)}</span> de <span className="font-bold text-gray-900 dark:text-white">{usuariosFiltrados.length}</span> usuários
            </span>
            
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPaginaAtual(prev => Math.max(prev - 1, 1))}
                disabled={paginaAtual === 1}
                className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-gray-700 dark:text-gray-300"
              >
                Anterior
              </button>
              
              <span className="text-sm font-medium text-gray-600 dark:text-gray-400 px-2">
                Página {paginaAtual} de {totalPaginas}
              </span>
              
              <button
                onClick={() => setPaginaAtual(prev => Math.min(prev + 1, totalPaginas))}
                disabled={paginaAtual === totalPaginas}
                className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-gray-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-gray-700 dark:text-gray-300"
              >
                Próxima
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
