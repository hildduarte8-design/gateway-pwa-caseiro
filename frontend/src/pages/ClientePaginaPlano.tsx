import { Usuario } from '../types/cobranca'

interface ClientePaginaPlanoProps {
  usuario: Usuario
}

export default function ClientePaginaPlano({ usuario }: ClientePaginaPlanoProps) {
  return (
    <div className="bg-white/80 dark:bg-[#0b0f19]/80 backdrop-blur-md rounded-2xl p-6 sm:p-8 border border-gray-200/60 dark:border-slate-800/80 shadow-xs transition-all">
      {/* Cabeçalho da Seção */}
      <div className="mb-6">
        <h2 className="text-xl sm:text-2xl font-extrabold text-gray-900 dark:text-white tracking-tight transition-colors flex items-center gap-2">
          📋 Meu Plano
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-medium mt-1 transition-colors">
          Detalhes do serviço contratado e ciclo de faturamento ativo.
        </p>
      </div>

      {/* Grid de Informações do Plano */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Card: Serviço Contratado */}
        <div className="p-5 bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-100 dark:border-indigo-900/50 transition-all flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 block mb-1 transition-colors">
              Serviço Contratado
            </span>
            <p className="font-black text-indigo-950 dark:text-indigo-100 text-lg sm:text-xl tracking-tight transition-colors">
              {usuario.servicoContratado || 'Nenhum plano definido'}
            </p>
          </div>
          
          <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Assinatura Ativa
          </div>
        </div>

        {/* Card: Dia do Vencimento */}
        <div className="p-5 bg-gray-50/80 dark:bg-slate-800/40 rounded-2xl border border-gray-200/80 dark:border-slate-700/60 transition-all flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 block mb-1 transition-colors">
              Dia do Vencimento
            </span>
            <p className="font-black text-gray-900 dark:text-white text-lg sm:text-xl tracking-tight transition-colors">
              Todo dia {usuario.diaVencimento || '--'}
            </p>
          </div>

          <p className="mt-4 text-xs font-medium text-gray-400 dark:text-gray-500 transition-colors">
            Faturamento recorrente mensal
          </p>
        </div>
      </div>
    </div>
  )
}
