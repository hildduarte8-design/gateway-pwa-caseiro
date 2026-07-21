import { useMemo } from 'react'
import { Cobranca } from '../types/cobranca'
import CobrancaCard from '../components/CobrancaCard'
import SkeletonCard from '../components/SkeletonCard'
import EmptyState from '../components/EmptyState'

type FiltroFatura = 'TODAS' | 'PENDENTE' | 'PAGA' | 'ATRASADA' | 'CANCELADA'

interface ClientePaginaFaturasProps {
  carregando: boolean
  cobrancas: Cobranca[]
  filtroFatura: FiltroFatura
  onFiltroChange: (filtro: FiltroFatura) => void
}

export default function ClientePaginaFaturas({
  carregando,
  cobrancas,
  filtroFatura,
  onFiltroChange,
}: ClientePaginaFaturasProps) {
  const filtros: { chave: FiltroFatura; label: string }[] = [
    { chave: 'TODAS', label: 'Todas' },
    { chave: 'PENDENTE', label: 'Pendentes' },
    { chave: 'ATRASADA', label: 'Atrasadas' },
    { chave: 'PAGA', label: 'Pagas' },
    { chave: 'CANCELADA', label: 'Canceladas' },
  ]

  // Calcula contagem por status
  const contagemPorStatus = useMemo(() => {
    return {
      TODAS: cobrancas.length,
      PENDENTE: cobrancas.filter((c) => c.status === 'PENDENTE').length,
      PAGA: cobrancas.filter((c) => c.status === 'PAGA').length,
      ATRASADA: cobrancas.filter((c) => c.status === 'ATRASADA').length,
      CANCELADA: cobrancas.filter((c) => c.status === 'CANCELADA').length,
    }
  }, [cobrancas])

  // Filtra e ordena faturas
  const faturasFiltradas = useMemo(() => {
    const filtradas =
      filtroFatura === 'TODAS' ? cobrancas : cobrancas.filter((c) => c.status === filtroFatura)

    return [...filtradas].sort(
      (a, b) => new Date(b.vencimento).getTime() - new Date(a.vencimento).getTime()
    )
  }, [cobrancas, filtroFatura])

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

  const filtroLabel = filtros.find((f) => f.chave === filtroFatura)?.label || 'Todas'

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-1 transition-colors">
          Minhas Faturas
        </h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm transition-colors">
          Histórico completo das suas cobranças, mais recentes primeiro.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {filtros.map((f) => {
          const ativo = filtroFatura === f.chave
          return (
            <button
              key={f.chave}
              onClick={() => onFiltroChange(f.chave)}
              className={`px-4 py-2 rounded-full text-sm font-semibold border-2 transition-colors ${
                ativo
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-300 hover:border-indigo-300 dark:hover:border-indigo-500'
              }`}
            >
              {f.label}
              <span className={`ml-2 ${ativo ? 'text-indigo-100' : 'text-gray-400 dark:text-slate-500'}`}>
                ({contagemPorStatus[f.chave]})
              </span>
            </button>
          )
        })}
      </div>

      {carregando ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : faturasFiltradas.length === 0 ? (
        <EmptyState
          icone="📭"
          titulo={
            filtroFatura === 'TODAS'
              ? 'Você ainda não tem nenhuma fatura registrada'
              : `Nenhuma fatura "${filtroLabel}" no momento`
          }
          subtitulo={
            filtroFatura === 'TODAS'
              ? undefined
              : 'Tente outro filtro para ver suas demais faturas.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {faturasFiltradas.map((cobranca: Cobranca) => (
            <CobrancaCard 
              key={cobranca.id} 
              cobranca={cobranca}
              token={token || undefined}
            />
          ))}
        </div>
      )}
    </div>
  )
}
