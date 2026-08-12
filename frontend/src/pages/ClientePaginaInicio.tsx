import { useMemo } from 'react'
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

export default function ClientePaginaInicio({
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
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight transition-colors">
          {saudacao}, {usuario.nome?.split(' ')[0] || 'Cliente'}! 👋
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium capitalize mt-1 transition-colors">
          {dataHoje}
        </p>
      </div>

      {/* Alerta de Cobranças Atrasadas */}
      {resumo.temAtrasada && (
        <div className="mb-6 p-4 bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-800/80 rounded-2xl flex items-center gap-3 transition-colors shadow-xs">
          <span className="text-2xl shrink-0">⚠️</span>
          <p className="text-xs sm:text-sm text-red-800 dark:text-red-300 font-semibold leading-relaxed transition-colors">
            Você tem cobranças atrasadas. Regularize para evitar interrupção do serviço.
          </p>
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
            <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md rounded-2xl p-4 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1 transition-colors">
                Total em Aberto
              </p>
              <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight transition-colors">
                R$ {resumo.totalAberto.toFixed(2).replace('.', ',')}
              </p>
            </div>

            <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md rounded-2xl p-4 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1 transition-colors">
                Faturas Pendentes
              </p>
              <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight transition-colors">
                {resumo.quantidadeAbertas}
              </p>
            </div>

            <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md rounded-2xl p-4 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1 transition-colors">
                Próximo Vencimento
              </p>
              <p className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white tracking-tight transition-colors">
                {resumo.proximoVencimento
                  ? resumo.proximoVencimento.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
                  : '—'}
              </p>
            </div>

            <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md rounded-2xl p-4 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all">
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1.5 transition-colors">
                Faturas Pagas no Período
              </p>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-2 bg-gray-100 dark:bg-slate-800 rounded-full overflow-hidden transition-colors">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${resumo.percentualPago}%` }}
                  />
                </div>
                <span className="text-xs font-extrabold text-gray-700 dark:text-gray-300 transition-colors">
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
            icone="🎉"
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
        <div className="mt-10 p-5 bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200/70 dark:border-indigo-800/60 rounded-2xl transition-colors shadow-xs">
          <p className="text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 font-medium leading-relaxed transition-colors">
            <strong>💡 Dica:</strong>{' '}
            {!notificacoesAtivas && 'Ative as notificações para receber alertas quando suas cobranças vencerem. '}
            {!appInstalado && 'Instale o app para receber notificações mesmo com o navegador fechado.'}
          </p>
        </div>
      )}
    </>
  )
}
