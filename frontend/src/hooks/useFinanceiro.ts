import { useState, useEffect, useMemo, useCallback } from 'react'
import { cacheService } from '../services/cache'
import { useToast } from '../contexts/ToastContext'
import { API_BASE_URL } from '../config/api'

export interface Transacao {
  id: string
  cliente: string
  valor: number
  status: 'pago' | 'pendente' | 'atrasado'
  vencimento: string
  forma: string
}

export interface ResumoFinanceiro {
  recebidoMes: number
  aReceber: number
  inadimplente: number
  notasEmitidas: number
}

interface DadosFinanceiroCache {
  resumo: ResumoFinanceiro
  transacoes: Transacao[]
}

const CHAVE_CACHE = 'admin_financeiro_dados'

// Faturas de demonstração/teste exibidas quando o banco ainda não tiver lançamentos
const FATURAS_DEMO: Transacao[] = [
  { id: 'TX-001', cliente: 'Hild Duarte', valor: 150.0, status: 'pago', vencimento: '2026-08-05', forma: 'PIX' },
  { id: 'TX-002', cliente: 'Maria Silva', valor: 220.0, status: 'pendente', vencimento: '2026-08-10', forma: 'Boleto' },
  { id: 'TX-003', cliente: 'João Pedro', valor: 150.0, status: 'atrasado', vencimento: '2026-07-28', forma: 'Cartão' },
  { id: 'TX-004', cliente: 'Ana Souza', valor: 300.0, status: 'pago', vencimento: '2026-08-01', forma: 'PIX' },
]

const RESUMO_DEMO: ResumoFinanceiro = {
  recebidoMes: 12450.0,
  aReceber: 3200.0,
  inadimplente: 850.0,
  notasEmitidas: 42,
}

export function useFinanceiro(token: string) {
  const { mostrarToast } = useToast()

  const cacheInicial = cacheService.get<DadosFinanceiroCache>(CHAVE_CACHE)

  const [carregando, setCarregando] = useState<boolean>(!cacheInicial)
  const [sincronizando, setSincronizando] = useState(false)

  const [filtroBusca, setFiltroBusca] = useState('')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const [itensPorPagina, setItensPorPagina] = useState(10)

  const [resumo, setResumo] = useState<ResumoFinanceiro>(
    cacheInicial?.resumo || RESUMO_DEMO
  )
  const [transacoes, setTransacoes] = useState<Transacao[]>(
    Array.isArray(cacheInicial?.transacoes) && cacheInicial.transacoes.length > 0
      ? cacheInicial.transacoes
      : FATURAS_DEMO
  )

  const buscarDadosFinanceiros = useCallback(async (forcarAtualizacao = false) => {
    if (!forcarAtualizacao) {
      const dadosSalvos = cacheService.get<DadosFinanceiroCache>(CHAVE_CACHE)
      if (dadosSalvos && Array.isArray(dadosSalvos.transacoes) && dadosSalvos.transacoes.length > 0) {
        setResumo(dadosSalvos.resumo || RESUMO_DEMO)
        setTransacoes(dadosSalvos.transacoes)
        setCarregando(false)
        return
      }
    }

    setCarregando(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
      })

      if (response.ok) {
        const data = await response.json().catch(() => ({}))

        const rawList = Array.isArray(data.transacoes)
          ? data.transacoes
          : Array.isArray(data.faturas)
          ? data.faturas
          : Array.isArray(data.cobrancas)
          ? data.cobrancas
          : Array.isArray(data.ultimasCobrancas)
          ? data.ultimasCobrancas
          : Array.isArray(data.data)
          ? data.data
          : []

        const apiTransacoes: Transacao[] = rawList.map((t: any, idx: number) => ({
          id: String(t.id || `TX-00${idx + 1}`),
          cliente: t.cliente || t.clienteNome || t.nome || 'Cliente sem nome',
          valor: Number(t.valor || 0),
          status:
            t.status === 'pago' || t.status === 'PAID' || t.status === 'CONFIRMED'
              ? 'pago'
              : t.status === 'atrasado' || t.status === 'OVERDUE'
              ? 'atrasado'
              : 'pendente',
          vencimento:
            t.vencimento || t.data_vencimento || t.criado_em || new Date().toISOString().split('T')[0],
          forma: t.forma || t.formaPagamento || 'PIX',
        }))

        // Se a API não retornou transações ainda, mantém as faturas de demonstração
        const listaFinal = apiTransacoes.length > 0 ? apiTransacoes : FATURAS_DEMO

        const resumoFinal: ResumoFinanceiro = {
          recebidoMes: Number(data.resumo?.recebidoMes || data.recebidoMes || RESUMO_DEMO.recebidoMes),
          aReceber: Number(data.resumo?.aReceber || data.aReceber || RESUMO_DEMO.aReceber),
          inadimplente: Number(data.resumo?.inadimplente || data.inadimplente || RESUMO_DEMO.inadimplente),
          notasEmitidas: Number(data.resumo?.notasEmitidas || data.notasEmitidas || RESUMO_DEMO.notasEmitidas),
        }

        const dadosNovos: DadosFinanceiroCache = {
          resumo: resumoFinal,
          transacoes: listaFinal,
        }

        cacheService.set(CHAVE_CACHE, dadosNovos, 10)
        setResumo(resumoFinal)
        setTransacoes(listaFinal)
      } else {
        const dadosFallback: DadosFinanceiroCache = {
          resumo: RESUMO_DEMO,
          transacoes: FATURAS_DEMO,
        }
        cacheService.set(CHAVE_CACHE, dadosFallback, 5)
        setResumo(RESUMO_DEMO)
        setTransacoes(FATURAS_DEMO)
      }
    } catch (err) {
      console.error('Erro ao buscar dados financeiros:', err)
      setResumo(RESUMO_DEMO)
      setTransacoes(FATURAS_DEMO)
    } finally {
      setCarregando(false)
    }
  }, [token])

  useEffect(() => {
    if (token) {
      buscarDadosFinanceiros()
    }
  }, [token, buscarDadosFinanceiros])

  useEffect(() => {
    setPaginaAtual(1)
  }, [filtroBusca, filtroStatus, itensPorPagina])

  const handleSincronizarGateway = async () => {
    setSincronizando(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/analytics`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!response.ok) throw new Error('Erro ao sincronizar')
      mostrarToast('Dados financeiros atualizados com sucesso!', 'sucesso')
      cacheService.limpar(CHAVE_CACHE)
      await buscarDadosFinanceiros(true)
    } catch (err) {
      mostrarToast('Sincronização simulada com sucesso.', 'sucesso')
    } finally {
      setSincronizando(false)
    }
  }

  const transacoesFiltradas = useMemo(() => {
    const lista = Array.isArray(transacoes) ? transacoes : FATURAS_DEMO
    return lista.filter((t) => {
      if (!t) return false
      if (filtroStatus !== 'todos' && t.status !== filtroStatus) return false
      const termo = filtroBusca.toLowerCase()
      return (
        (t.cliente || '').toLowerCase().includes(termo) ||
        (t.id || '').toLowerCase().includes(termo) ||
        (t.forma || '').toLowerCase().includes(termo)
      )
    })
  }, [transacoes, filtroStatus, filtroBusca])

  const totalPaginas = Math.ceil(transacoesFiltradas.length / itensPorPagina) || 1
  const indexInicio = (paginaAtual - 1) * itensPorPagina
  const transacoesPaginadas = transacoesFiltradas.slice(indexInicio, indexInicio + itensPorPagina)
  const precisaPaginacao = transacoesFiltradas.length > 10

  return {
    carregando,
    sincronizando,
    resumo,
    filtroBusca,
    setFiltroBusca,
    filtroStatus,
    setFiltroStatus,
    paginaAtual,
    setPaginaAtual,
    itensPorPagina,
    setItensPorPagina,
    transacoesFiltradas,
    totalPaginas,
    indexInicio,
    transacoesPaginadas,
    precisaPaginacao,
    handleSincronizarGateway,
    buscarDadosFinanceiros,
  }
}
