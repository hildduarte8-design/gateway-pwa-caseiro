import { useState, useEffect, useMemo, useCallback } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'
import { limparFormato, converterValorParaBackend } from '../utils/formatters'
import { apiClient } from '../lib/apiClient'
import { API_BASE_URL } from '../config/api'

export interface ClienteAdmin {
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
  servico_id?: number | null
  criado_em?: string
  deletadoEm?: string | null
}

export interface Servico {
  id: number
  nome: string
  preco: string | number
  descricao?: string
}

const CHAVE_CACHE_CLIENTES = 'admin_clientes_lista'
const CHAVE_CACHE_SERVICOS = 'admin_servicos_lista'

function traduzirErro(mensagemOriginal: string): string {
  const msg = mensagemOriginal.toLowerCase()
  if (msg.includes('duplicate key') && msg.includes('email')) return 'Já existe uma conta cadastrada com este E-mail.'
  if (msg.includes('duplicate key') && (msg.includes('cpf') || msg.includes('cnpj'))) return 'Já existe uma conta cadastrada com este CPF/CNPJ.'
  return mensagemOriginal
}

export function useClientes(token: string, onUpdateAnalytics: () => void) {
  const { mostrarToast } = useToast()

  const [clientes, setClientes] = useState<ClienteAdmin[]>(() => cacheService.get<ClienteAdmin[]>(CHAVE_CACHE_CLIENTES) || [])
  const [servicos, setServicos] = useState<Servico[]>(() => cacheService.get<Servico[]>(CHAVE_CACHE_SERVICOS) || [])
  const [carregando, setCarregando] = useState<boolean>(!cacheService.get(CHAVE_CACHE_CLIENTES))
  const [erro, setErro] = useState('')

  const [filtroBusca, setFiltroBusca] = useState('')
  const [ordenacao, setOrdenacao] = useState<'recentes' | 'alfabetica'>('recentes')
  const [mostrarAtrasados, setMostrarAtrasados] = useState(false)
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [formEdicao, setFormEdicao] = useState<Partial<ClienteAdmin>>({})
  const [salvando, setSalvando] = useState(false)
  const [notificandoId, setNotificandoId] = useState<number | null>(null)

  // 1. BUSCAR CLIENTES E SERVIÇOS
  const buscarDadosIniciais = useCallback(async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const clientesSalvos = cacheService.get<ClienteAdmin[]>(CHAVE_CACHE_CLIENTES)
      const servicosSalvos = cacheService.get<Servico[]>(CHAVE_CACHE_SERVICOS)
      if (Array.isArray(clientesSalvos) && Array.isArray(servicosSalvos)) {
        setClientes(clientesSalvos)
        setServicos(servicosSalvos)
        setCarregando(false)
        return
      }
    }

    setCarregando(true)
    setErro('')
    try {
      const [listaClientes, listaServicos] = await Promise.all([
        apiClient.getArray<ClienteAdmin>('/api/admin/clientes', { token }),
        apiClient.getArray<Servico>('/api/servicos', { token }),
      ])

      cacheService.set(CHAVE_CACHE_CLIENTES, listaClientes, 10)
      cacheService.set(CHAVE_CACHE_SERVICOS, listaServicos, 15)

      setClientes(listaClientes)
      setServicos(listaServicos)
    } catch (err) {
      setErro('Não foi possível carregar os dados. Verifique a conexão.')
    } finally {
      setCarregando(false)
    }
  }, [token])

  useEffect(() => {
    buscarDadosIniciais()
  }, [buscarDadosIniciais])

  useEffect(() => {
    setPaginaAtual(1)
  }, [filtroBusca, mostrarAtrasados, ordenacao, itensPorPagina])

  // 2. SALVAR EDIÇÃO
  const salvarEdicao = async (clienteId: number) => {
    setSalvando(true)
    try {
      const payload = {
        ...formEdicao,
        cpfCnpj: formEdicao.cpfCnpj ? limparFormato(formEdicao.cpfCnpj) : undefined,
        telefone: formEdicao.telefone ? limparFormato(formEdicao.telefone) : undefined,
        valorMensalidade: formEdicao.valorMensalidade ? converterValorParaBackend(String(formEdicao.valorMensalidade)) : undefined,
        servico_id: formEdicao.servico_id ? Number(formEdicao.servico_id) : null,
      }

      await apiClient.put(`/api/admin/clientes/${clienteId}`, payload, { token })

      mostrarToast('Cliente atualizado com sucesso!', 'sucesso')
      setEditandoId(null)
      cacheService.limpar(CHAVE_CACHE_CLIENTES)
      await buscarDadosIniciais(true)
      onUpdateAnalytics()
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao salvar alterações.'), 'erro')
    } finally {
      setSalvando(false)
    }
  }

  // 3. REMOVER CLIENTE
  const removerCliente = async (clienteId: number, nome: string) => {
    if (!window.confirm(`Tem certeza que deseja remover "${nome}"?`)) return
    try {
      await apiClient.delete(`/api/admin/clientes/${clienteId}`, { token })

      mostrarToast(`Cliente "${nome}" removido.`, 'sucesso')
      cacheService.limpar(CHAVE_CACHE_CLIENTES)
      await buscarDadosIniciais(true)
      onUpdateAnalytics()
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao remover cliente.'), 'erro')
    }
  }

  // 4. NOTIFICAR CLIENTE
  const enviarAlertaManual = async (clienteId: number, nome: string) => {
    setNotificandoId(clienteId)
    try {
      await apiClient.post(`/api/admin/notificar/${clienteId}`, undefined, { token })
      mostrarToast(`Alerta enviado para ${nome}.`, 'sucesso')
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao enviar alerta.'), 'erro')
    } finally {
      setNotificandoId(null)
    }
  }

  // 5. EXPORTAR RELATÓRIO CSV (Manter download de Blob)
  const handleExportarCSV = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/exportar-clientes`, {
        headers: { Authorization: `Bearer ${token}` },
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
      mostrarToast('Relatório baixado com sucesso!', 'sucesso')
    } catch (err) {
      mostrarToast('Erro ao baixar relatório CSV.', 'erro')
    }
  }

  const listaFiltrada = useMemo(() => {
    const lista = Array.isArray(clientes) ? clientes : []
    let filtrada = lista.filter(
      (c) =>
        (c.nome || '').toLowerCase().includes(filtroBusca.toLowerCase()) ||
        (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) ||
        (c.telefone || '').includes(filtroBusca)
    )
    if (mostrarAtrasados) filtrada = filtrada.filter((c) => c.temCobrancaAtrasada)
    filtrada.sort((a, b) => (ordenacao === 'alfabetica' ? a.nome.localeCompare(b.nome) : b.id - a.id))
    return filtrada
  }, [clientes, filtroBusca, mostrarAtrasados, ordenacao])

  const totalPaginas = Math.ceil(listaFiltrada.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const clientesPaginados = listaFiltrada.slice(indexInicio, indexInicio + itensPorPagina)

  return {
    clientes,
    servicos,
    carregando,
    erro,
    filtroBusca,
    setFiltroBusca,
    ordenacao,
    setOrdenacao,
    mostrarAtrasados,
    setMostrarAtrasados,
    paginaAtual,
    setPaginaAtual,
    itensPorPagina,
    setItensPorPagina,
    editandoId,
    setEditandoId,
    formEdicao,
    setFormEdicao,
    salvando,
    notificandoId,
    listaFiltrada,
    totalPaginas,
    indexInicio,
    clientesPaginados,
    buscarDadosIniciais,
    salvarEdicao,
    removerCliente,
    enviarAlertaManual,
    handleExportarCSV,
    BACKEND_URL: API_BASE_URL,
  }
}
