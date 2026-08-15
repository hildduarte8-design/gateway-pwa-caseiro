import { useState, useEffect, useMemo } from 'react'
import {
  ShieldCheck,
  UserPlus,
  RefreshCw,
  Loader2,
  X,
  Search,
} from 'lucide-react'
import { useToast } from '../contexts/ToastContext'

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

  // Estados do Formulário Inline de Novo Colaborador
  const [mostrarFormNovo, setMostrarFormNovo] = useState(false)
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
        headers: { Authorization: `Bearer ${token}` },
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
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome: novoNome,
          email: novoEmail,
          password: novaSenha,
          role: novoRole,
        }),
      })

      if (response.ok) {
        mostrarToast('Colaborador cadastrado com sucesso!', 'sucesso')
        setMostrarFormNovo(false)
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
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role: novoCargo }),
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
  const usuariosFiltrados = useMemo(() => {
    return usuarios.filter((user) => {
      const cargo = (user.role || '').toLowerCase()

      // 🔒 TRAVA DE SEGURANÇA: Oculta clientes ou quem não tem cargo administrativo
      const cargosPermitidos = ['admin', 'gestor', 'financeiro', 'suporte', 'atendente']
      if (!cargosPermitidos.includes(cargo)) {
        return false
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
          <h3 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <span>Equipe & Permissões</span>
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">
            Gerencie os colaboradores que possuem acesso administrativo ao painel.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {!mostrarFormNovo && (
            <button
              type="button"
              onClick={() => setMostrarFormNovo(true)}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white rounded-xl text-xs sm:text-sm font-bold transition-all shadow-sm shadow-indigo-600/30 cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Novo Colaborador</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => carregarUsuarios(true)}
            disabled={carregando}
            className="px-3.5 py-2.5 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-xl text-xs sm:text-sm font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition-all active:scale-95 cursor-pointer shadow-xs disabled:opacity-50 flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            title="Atualizar lista"
          >
            {carregando ? (
              <Loader2 className="w-4 h-4 animate-spin text-indigo-500 shrink-0" />
            ) : (
              <RefreshCw className="w-4 h-4 shrink-0" />
            )}
          </button>
        </div>
      </div>

      {/* Formulário Inline de Novo Colaborador */}
      {mostrarFormNovo && (
        <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-indigo-200/70 dark:border-indigo-900/50 rounded-2xl p-5 sm:p-6 shadow-xs transition-all space-y-4">
          <div className="flex justify-between items-center border-b border-gray-100 dark:border-slate-800 pb-3">
            <h4 className="font-extrabold text-sm sm:text-base text-gray-900 dark:text-white tracking-tight flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>Cadastrar Novo Colaborador</span>
            </h4>
            <button
              type="button"
              onClick={() => setMostrarFormNovo(false)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1 rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              title="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={criarUsuario} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Nome Completo
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Ana Souza"
                  value={novoNome}
                  onChange={(e) => setNovoNome(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  E-mail de Acesso
                </label>
                <input
                  type="email"
                  required
                  placeholder="colaborador@email.com"
                  value={novoEmail}
                  onChange={(e) => setNovoEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Senha Inicial
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-gray-300 mb-1">
                  Cargo / Nível de Acesso
                </label>
                <select
                  value={novoRole}
                  onChange={(e) => setNovoRole(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white cursor-pointer"
                >
                  <option value="suporte">Suporte</option>
                  <option value="financeiro">Financeiro</option>
                  <option value="gestor">Gestor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMostrarFormNovo(false)}
                className="px-4 py-2.5 rounded-xl font-bold text-xs bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700 transition-all cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvando}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all active:scale-95 shadow-sm shadow-indigo-600/30 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {salvando ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <span>Salvar Colaborador</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Barra de Ferramentas */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md p-4 border border-gray-200/60 dark:border-slate-800/80 rounded-2xl shadow-xs">
        <div className="w-full sm:w-96 relative">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="text"
            placeholder="Buscar por nome, e-mail ou cargo..."
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl text-xs sm:text-sm font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 transition-all text-gray-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-2 text-xs font-bold text-gray-600 dark:text-gray-400 w-full sm:w-auto justify-end">
          <label htmlFor="itensPorPagina" className="whitespace-nowrap">
            Mostrar:
          </label>
          <select
            id="itensPorPagina"
            value={itensPorPagina}
            onChange={(e) => setItensPorPagina(Number(e.target.value))}
            className="bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 rounded-xl p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 cursor-pointer text-gray-900 dark:text-white font-bold"
          >
            <option value={10}>10</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
          </select>
        </div>
      </div>

      {/* Conteúdo Adaptativo: Cards no Mobile / Tabela no Desktop */}
      <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md border border-gray-200/60 dark:border-slate-800/80 rounded-2xl overflow-hidden shadow-xs">
        {carregando ? (
          <div className="p-12 text-center text-xs sm:text-sm font-medium text-gray-500">
            Carregando equipe...
          </div>
        ) : usuariosPaginados.length === 0 ? (
          <div className="p-12 text-center text-xs sm:text-sm font-medium text-gray-500 dark:text-gray-400">
            Nenhum colaborador encontrado.
          </div>
        ) : (
          <>
            {/* Visualização Mobile: Cards empilhados */}
            <div className="block md:hidden divide-y divide-gray-100 dark:divide-slate-800/60">
              {usuariosPaginados.map((user) => (
                <div key={user.id} className="p-4 space-y-3 hover:bg-gray-50/50 dark:hover:bg-slate-800/20 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-400">#{user.id}</span>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide border ${
                        user.role === 'admin'
                          ? 'bg-purple-100/80 text-purple-800 border-purple-200/80 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/60'
                          : user.role === 'gestor'
                            ? 'bg-indigo-100/80 text-indigo-800 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60'
                            : user.role === 'financeiro'
                              ? 'bg-emerald-100/80 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
                              : user.role === 'atendente'
                                ? 'bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
                                : 'bg-gray-100/80 text-gray-800 border-gray-200/80 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700'
                      }`}
                    >
                      {user.role || 'Sem cargo'}
                    </span>
                  </div>

                  <div>
                    <p className="font-extrabold text-gray-900 dark:text-white text-sm sm:text-base">
                      {user.nome || user.email.split('@')[0]}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium mt-0.5">
                      {user.email}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-gray-100 dark:border-slate-800">
                    <label className="block text-[11px] font-bold text-gray-500 dark:text-gray-400 mb-1">
                      Alterar Cargo:
                    </label>
                    <select
                      value={user.role || ''}
                      onChange={(e) => alterarCargo(user.id, e.target.value)}
                      disabled={atualizandoId === user.id}
                      className="w-full bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 text-gray-800 dark:text-gray-200 text-xs font-bold rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 p-2.5 disabled:opacity-50 cursor-pointer"
                    >
                      <option value="suporte">Suporte</option>
                      <option value="financeiro">Financeiro</option>
                      <option value="gestor">Gestor</option>
                      <option value="admin">Admin</option>
                      <option value="vendedor">Atendente</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>

            {/* Visualização Desktop: Tabela limpa */}
            <div className="hidden md:block overflow-x-auto min-h-[300px]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/60 dark:bg-slate-900/60 border-b border-gray-200/60 dark:border-slate-800/80">
                    <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      ID
                    </th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Colaborador
                    </th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      E-mail
                    </th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Cargo Atual
                    </th>
                    <th className="p-4 text-xs font-extrabold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Gerenciar Cargo
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {usuariosPaginados.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-gray-200/60 dark:border-slate-800/60 hover:bg-gray-50/50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <td className="p-4 text-xs sm:text-sm font-bold text-gray-900 dark:text-gray-300">
                        #{user.id}
                      </td>
                      <td className="p-4 text-xs sm:text-sm text-gray-900 dark:text-white font-extrabold">
                        {user.nome || user.email.split('@')[0]}
                      </td>
                      <td className="p-4 text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium">
                        {user.email}
                      </td>
                      <td className="p-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold uppercase border ${
                            user.role === 'admin'
                              ? 'bg-purple-100/80 text-purple-800 border-purple-200/80 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800/60'
                              : user.role === 'gestor'
                                ? 'bg-indigo-100/80 text-indigo-800 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/60'
                                : user.role === 'financeiro'
                                  ? 'bg-emerald-100/80 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60'
                                  : user.role === 'atendente'
                                    ? 'bg-amber-100/80 text-amber-800 border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/60'
                                    : 'bg-gray-100/80 text-gray-800 border-gray-200/80 dark:bg-slate-800 dark:text-gray-300 dark:border-slate-700'
                          }`}
                        >
                          {user.role || 'Sem cargo'}
                        </span>
                      </td>
                      <td className="p-4">
                        <select
                          value={user.role || ''}
                          onChange={(e) => alterarCargo(user.id, e.target.value)}
                          disabled={atualizandoId === user.id}
                          className="bg-gray-50/60 dark:bg-slate-900/60 border border-gray-200/80 dark:border-slate-800 text-gray-800 dark:text-gray-200 text-xs font-bold rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 block p-2 disabled:opacity-50 cursor-pointer"
                        >
                          <option value="suporte">Suporte</option>
                          <option value="financeiro">Financeiro</option>
                          <option value="gestor">Gestor</option>
                          <option value="admin">Admin</option>
                          <option value="vendedor">Atendente</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {/* Paginação */}
        {totalPaginas > 1 && (
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-200/60 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 gap-4">
            <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-gray-400">
              Mostrando <span className="font-extrabold text-gray-900 dark:text-white">{indexInicio + 1}</span> até{' '}
              <span className="font-extrabold text-gray-900 dark:text-white">
                {Math.min(indexInicio + itensPorPagina, usuariosFiltrados.length)}
              </span>{' '}
              de <span className="font-extrabold text-gray-900 dark:text-white">{usuariosFiltrados.length}</span> colaboradores
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaginaAtual((prev) => Math.max(prev - 1, 1))}
                disabled={paginaAtual === 1}
                className="px-3.5 py-1.5 rounded-xl border border-gray-200/80 dark:border-slate-800 text-xs font-bold hover:bg-white dark:hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 cursor-pointer text-gray-700 dark:text-gray-300 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                Anterior
              </button>

              <span className="text-xs font-extrabold text-gray-600 dark:text-gray-400 px-2">
                Página {paginaAtual} de {totalPaginas}
              </span>

              <button
                type="button"
                onClick={() => setPaginaAtual((prev) => Math.min(prev + 1, totalPaginas))}
                disabled={paginaAtual === totalPaginas}
                className="px-3.5 py-1.5 rounded-xl border border-gray-200/80 dark:border-slate-800 text-xs font-bold hover:bg-white dark:hover:bg-slate-800 disabled:opacity-50 transition-all active:scale-95 cursor-pointer text-gray-700 dark:text-gray-300 shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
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
