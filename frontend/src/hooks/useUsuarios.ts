import { useState, useEffect, useMemo, useCallback } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'
import { apiClient } from '../lib/apiClient'

export interface Usuario {
  id: number
  nome?: string
  email: string
  role?: string
}

const CHAVE_CACHE = 'admin_usuarios_dados'

export function useUsuarios(token?: string, _BACKEND_URL?: string) {
  const { mostrarToast } = useToast()

  const cacheInicial = cacheService.get<Usuario[]>(CHAVE_CACHE)

  const [usuarios, setUsuarios] = useState<Usuario[]>(
    Array.isArray(cacheInicial) ? cacheInicial : []
  )
  const [carregando, setCarregando] = useState<boolean>(!cacheInicial)
  const [atualizandoId, setAtualizandoId] = useState<number | null>(null)

  // Novo Colaborador
  const [mostrarFormNovo, setMostrarFormNovo] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [novoNome, setNovoNome] = useState('')
  const [novoEmail, setNovoEmail] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [novoRole, setNovoRole] = useState('suporte')

  // Filtros e Paginação
  const [busca, setBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  // 1. CARREGAR USUÁRIOS VIA API CLIENT
  const carregarUsuarios = useCallback(
    async (forcarAtualizacao = false) => {
      if (!forcarAtualizacao) {
        const dadosSalvos = cacheService.get<Usuario[]>(CHAVE_CACHE)
        if (Array.isArray(dadosSalvos) && dadosSalvos.length > 0) {
          setUsuarios(dadosSalvos)
          setCarregando(false)
          return
        }
      }

      setCarregando(true)
      try {
        const dados = await apiClient.getArray<Usuario>('/api/admin/usuarios', { token })
        cacheService.set(CHAVE_CACHE, dados, 5)
        setUsuarios(dados)
      } catch (error: any) {
        console.error('Erro na requisição de usuários:', error)
        mostrarToast(error?.message || 'Falha ao carregar usuários', 'erro')
      } finally {
        setCarregando(false)
      }
    },
    [token, mostrarToast]
  )

  // 2. CRIAR NOVO COLABORADOR
  const criarUsuario = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!novoNome || !novoEmail || !novaSenha) {
      mostrarToast('Preencha todos os campos obrigatórios', 'erro')
      return
    }

    setSalvando(true)
    try {
      await apiClient.post(
        '/api/admin/usuarios',
        {
          nome: novoNome,
          email: novoEmail,
          password: novaSenha,
          role: novoRole,
        },
        { token }
      )

      mostrarToast('Colaborador cadastrado com sucesso!', 'sucesso')
      setMostrarFormNovo(false)
      setNovoNome('')
      setNovoEmail('')
      setNovaSenha('')
      setNovoRole('suporte')
      cacheService.limpar(CHAVE_CACHE)
      await carregarUsuarios(true)
    } catch (error: any) {
      mostrarToast(error?.message || 'Erro ao cadastrar colaborador', 'erro')
    } finally {
      setSalvando(false)
    }
  }

  // 3. ALTERAR CARGO DO USUÁRIO
  const alterarCargo = async (id: number, novoCargo: string) => {
    setAtualizandoId(id)
    try {
      await apiClient.put(
        `/api/admin/usuarios/${id}/role`,
        { role: novoCargo },
        { token }
      )

      mostrarToast('Cargo atualizado com sucesso!', 'sucesso')
      cacheService.limpar(CHAVE_CACHE)
      await carregarUsuarios(true)
    } catch (error: any) {
      mostrarToast(error?.message || 'Erro ao atualizar cargo', 'erro')
    } finally {
      setAtualizandoId(null)
    }
  }

  useEffect(() => {
    carregarUsuarios()
  }, [carregarUsuarios])

  useEffect(() => {
    setPaginaAtual(1)
  }, [busca, itensPorPagina])

  const usuariosFiltrados = useMemo(() => {
    const lista = Array.isArray(usuarios) ? usuarios : []
    return lista.filter((user) => {
      const cargo = (user.role || '').toLowerCase()
      const cargosPermitidos = ['admin', 'gestor', 'financeiro', 'suporte', 'atendente']
      if (!cargosPermitidos.includes(cargo)) return false

      const termo = busca.toLowerCase()
      const nome = (user.nome || '').toLowerCase()
      const email = (user.email || '').toLowerCase()
      return nome.includes(termo) || email.includes(termo) || cargo.includes(termo)
    })
  }, [usuarios, busca])

  const totalPaginas = Math.ceil(usuariosFiltrados.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const usuariosPaginados = usuariosFiltrados.slice(indexInicio, indexInicio + itensPorPagina)

  return {
    carregando,
    atualizandoId,
    mostrarFormNovo,
    setMostrarFormNovo,
    salvando,
    novoNome,
    setNovoNome,
    novoEmail,
    setNovoEmail,
    novaSenha,
    setNovaSenha,
    novoRole,
    setNovoRole,
    busca,
    setBusca,
    paginaAtual,
    setPaginaAtual,
    itensPorPagina,
    setItensPorPagina,
    totalPaginas,
    indexInicio,
    usuariosFiltrados,
    usuariosPaginados,
    carregarUsuarios,
    criarUsuario,
    alterarCargo,
  }
}
