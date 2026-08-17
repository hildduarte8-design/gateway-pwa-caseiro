import { useState, useEffect, useMemo } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'
import { limparFormato, converterValorParaBackend } from '../utils/formatters'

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

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'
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

  const buscarDadosIniciais = async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const clientesSalvos = cacheService.get<ClienteAdmin[]>(CHAVE_CACHE_CLIENTES)
      const servicosSalvos = cacheService.get<Servico[]>(CHAVE_CACHE_SERVICOS)
      if (clientesSalvos && servicosSalvos) {
        setClientes(clientesSalvos)
        setServicos(servicosSalvos)
        setCarregando(false)
        return
      }
    }

    setCarregando(true)
    setErro('')
    try {
      const [resClientes, resServicos] = await Promise.all([
        fetch(`${BACKEND_URL}/api/admin/clientes`, { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`${BACKEND_URL}/api/servicos`, { headers: { Authorization: `Bearer ${token}` } })
      ])

      if (!resClientes.ok || !resServicos.ok) throw new Error('Falha ao carregar dados')

      const dataClientes = await resClientes.json()
      const dataServicos = await resServicos.json()

      const listaClientes = dataClientes.data || []
      const listaServicos = dataServicos.data || []

      cacheService.set(CHAVE_CACHE_CLIENTES, listaClientes, 10)
      cacheService.set(CHAVE_CACHE_SERVICOS, listaServicos, 15)

      setClientes(listaClientes)
      setServicos(listaServicos)
    } catch (err) {
      setErro('Não foi possível carregar os dados. Verifique a conexão.')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    buscarDadosIniciais()
  }, [])

  useEffect(() => {
    setPaginaAtual(1)
  }, [filtroBusca, mostrarAtrasados, ordenacao, itensPorPagina])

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
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(payload),
      })
      if (!response.ok) {
        const data = await response.json().catch(() => null)
        throw new Error(data?.message || 'Erro ao salvar')
      }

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

  const removerCliente = async (clienteId: number, nome: string) => {
    if (!window.confirm(`Tem certeza que deseja remover "${nome}"?`)) return
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error((await response.text()) || 'Erro ao remover')
      mostrarToast(`Cliente "${nome}" removido.`, 'sucesso')
      cacheService.limpar(CHAVE_CACHE_CLIENTES)
      await buscarDadosIniciais(true)
      onUpdateAnalytics()
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao remover cliente.'), 'erro')
    }
  }

  const enviarAlertaManual = async (clienteId: number, nome: string) => {
    setNotificandoId(clienteId)
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/notificar/${clienteId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error((await response.text()) || 'Erro ao notificar')
      mostrarToast(`Alerta enviado para ${nome}.`, 'sucesso')
    } catch (err: any) {
      mostrarToast(traduzirErro(err.message || 'Erro ao enviar alerta.'), 'erro')
    } finally {
      setNotificandoId(null)
    }
  }

  const handleExportarCSV = async () => {
    try {
      const response = await fetch(`${BACKEND_URL}/api/admin/exportar-clientes`, {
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
    let filtrada = clientes.filter(
      (c) =>
        c.nome.toLowerCase().includes(filtroBusca.toLowerCase()) ||
        (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) ||
        c.telefone.includes(filtroBusca)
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
    BACKEND_URL,
  }
}
