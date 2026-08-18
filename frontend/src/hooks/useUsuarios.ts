import { useState, useEffect, useMemo } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'

export interface Usuario {
  id: number
  nome?: string
  email: string
  role?: string
}

const CHAVE_CACHE = 'admin_usuarios_dados'

export function useUsuarios(token: string, BACKEND_URL: string) {
  const { mostrarToast } = useToast()

  const cacheInicial = cacheService.get<Usuario[]>(CHAVE_CACHE)

  const [usuarios, setUsuarios] = useState<Usuario[]>(cacheInicial || [])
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

  const carregarUsuarios = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const dadosSalvos = cacheService.get<Usuario[]>(CHAVE_CACHE)
      if (dadosSalvos) {
        setUsuarios(dadosSalvos)
        setCarregando(false)
        return
      }
    }

    setCarregando(true)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/usuarios`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const result = await response.json()
        const dados: Usuario[] = result.data || []
        cacheService.set(CHAVE_CACHE, dados, 5)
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
        cacheService.limpar(CHAVE_CACHE)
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
        cacheService.limpar(CHAVE_CACHE)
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

  useEffect(() => {
    setPaginaAtual(1)
  }, [busca, itensPorPagina])

  const usuariosFiltrados = useMemo(() => {
    return usuarios.filter((user) => {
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
