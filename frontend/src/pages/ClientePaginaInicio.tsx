import { useMemo } from 'react'
import {
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  Calendar,
  DollarSign,
  Clock,
  Sparkles,
} from 'lucide-react'
import { Cobranca, Usuario } from '../types/cobranca'
import CobrancaCard from '../components/CobrancaCard'
import SkeletonCard, { SkeletonResumoCard } from '../components/SkeletonCard'
import EmptyState from '../components/EmptyState'
import NotificacaoStatus from '../components/NotificacaoStatus'

interface ClientePaginaInicioProps {
  usuario: Usuario
  carregando: boolean
  cobrancas: Cobranca[]
  notificacoesAtivas: boolean
  appInstalado: boolean
  onAtivarNotificacoes: () => void
  onDispararNotificacao: () => void
  onInstalarApp: () => void
}

export function ClientePaginaInicio({
  usuario,
  carregando,
  cobrancas,
  notificacoesAtivas,
  appInstalado,
  onAtivarNotificacoes,
  onDispararNotificacao,
  onInstalarApp,
}: ClientePaginaInicioProps) {
  // Calcula saudação baseada na hora
  const saudacao = useMemo(() => {
    const hora = new Date().getHours()
    if (hora < 12) return 'Bom dia'
    if (hora < 18) return 'Boa tarde'
    return 'Boa noite'
  }, [])

  // Formata data de hoje
  const dataHoje = useMemo(() => {
    return new Date().toLocaleDateString('pt-BR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    })
  }, [])

  // Calcula resumo das cobranças
  const resumo = useMemo(() => {
    const abertas = cobrancas.filter((c) => c.status === 'PENDENTE' || c.status === 'ATRASADA')
    const totalAberto = abertas.reduce((soma, c) => soma + Number(c.valor), 0)
    const temAtrasada = cobrancas.some((c) => c.status === 'ATRASADA')

    const proximaAberta = [...abertas].sort(
      (a, b) => new Date(a.vencimento).getTime() - new Date(b.vencimento).getTime()
    )[0]

    const pagas = cobrancas.filter((c) => c.status === 'PAGA').length
    const totalCobrancas = cobrancas.length
    const percentualPago = totalCobrancas > 0 ? Math.round((pagas / totalCobrancas) * 100) : 0

    return {
      totalAberto,
      quantidadeAbertas: abertas.length,
      temAtrasada,
      proximoVencimento: proximaAberta ? new Date(proximaAberta.vencimento) : null,
      percentualPago,
    }
  }, [cobrancas])

  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null

  return (
    <>
      {/* Cabeçalho de Boas-vindas */}
      <div className="mb-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight transition-colors flex items-center gap-2">
          <span>
            {saudacao}, {usuario.nome?.split(' ')[0] || 'Cliente'}!
          </span>
          <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium capitalize mt-1 transition-colors">
          {dataHoje}
        </p>
      </div>

      {/* Alerta de Cobranças Atrasadas */}
      {resumo.temAtrasada && (
        <div className="mb-6 p-4 bg-rose-50/90 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900/80 rounded-2xl flex items-center gap-3 transition-all shadow-xs">
          <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/60 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-extrabold text-rose-900 dark:text-rose-200">
              Atenção com suas faturas
            </h4>
            <p className="text-xs text-rose-700 dark:text-rose-300 font-medium leading-relaxed mt-0.5">
              Você possui cobranças em atraso. Regularize o pagamento para evitar a suspensão temporária dos serviços.
            </p>
          </div>
        </div>
      )}

      {/* Resumo de Métricas / Skeletons */}
      {carregando ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <SkeletonResumoCard />
          <SkeletonResumoCard />
          <SkeletonResumoCard />
          <SkeletonResumoCard />
        </div>
      ) : (
        cobrancas.length > 0 && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {/* Card 1: Total em Aberto */}
            <div className="bg-white/90 dark:bg-[#0b0f19]/90 rounded-2xl p-4 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Total em Aberto
                </span>
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                  <DollarSign className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                R$ {resumo.totalAberto.toFixed(2).replace('.', ',')}
              </p>
            </div>

            {/* Card 2: Faturas Pendentes */}
            <div className="bg-white/90 dark:bg-[#0b0f19]/90 rounded-2xl p-4 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Faturas Pendentes
                </span>
                <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 flex items-center justify-center text-amber-600 dark:text-amber-400">
                  <Clock className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                {resumo.quantidadeAbertas}
              </p>
            </div>

            {/* Card 3: Próximo Vencimento */}
            <div className="bg-white/90 dark:bg-[#0b0f19]/90 rounded-2xl p-4 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Próximo Vencimento
                </span>
                <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/50 flex items-center justify-center text-sky-600 dark:text-sky-400">
                  <Calendar className="w-4 h-4" />
                </div>
              </div>
              <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight">
                {resumo.proximoVencimento
                  ? resumo.proximoVencimento.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
                  : '—'}
              </p>
            </div>

            {/* Card 4: Progresso de Quitação */}
            <div className="bg-white/90 dark:bg-[#0b0f19]/90 rounded-2xl p-4 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all flex flex-col justify-between">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                  Faturas Pagas
                </span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className="flex-1 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${resumo.percentualPago}%` }}
                  />
                </div>
                <span className="text-xs font-extrabold text-gray-700 dark:text-gray-300">
                  {resumo.percentualPago}%
                </span>
              </div>
            </div>
          </div>
        )
      )}

      {/* Componente de Status de Notificações / PWA */}
      <NotificacaoStatus
        ativa={notificacoesAtivas}
        appInstalado={appInstalado}
        onAtivar={onAtivarNotificacoes}
        onDisparar={onDispararNotificacao}
        onInstalar={onInstalarApp}
      />

      {/* Lista de Cobranças Ativas */}
      <div className="mt-8">
        <h3 className="text-lg font-extrabold text-gray-900 dark:text-white mb-4 tracking-tight transition-colors">
          Cobranças Ativas
        </h3>

        {carregando ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : cobrancas.length === 0 ? (
          <EmptyState
            icone="✓"
            titulo="Nenhuma cobrança ativa no momento"
            subtitulo="Assim que uma nova fatura for gerada, ela vai aparecer aqui."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cobrancas.map((cobranca: Cobranca) => (
              <CobrancaCard
                key={cobranca.id}
                cobranca={cobranca}
                token={token || undefined}
              />
            ))}
          </div>
        )}
      </div>

      {/* Dica para Ativação de Notificações / Instalação PWA */}
      {(!notificacoesAtivas || !appInstalado) && (
        <div className="mt-10 p-4 bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/60 rounded-2xl transition-all shadow-xs flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center shrink-0 mt-0.5">
            <Lightbulb className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 font-medium leading-relaxed">
            <strong>Dica Útil:</strong>{' '}
            {!notificacoesAtivas &&
              'Ative as notificações para receber alertas instantâneos antes do vencimento das suas faturas. '}
            {!appInstalado &&
              'Instale nosso aplicativo diretamente no seu dispositivo para acessar suas cobranças com mais facilidade.'}
          </p>
        </div>
      )}
    </>
  )
}

// Suporta tanto "import { ClientePaginaInicio }" quanto "import ClientePaginaInicio"
export default ClientePaginaInicio
