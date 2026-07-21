import { Usuario } from '../types/cobranca'

interface ClientePaginaPlanoProps {
  usuario: Usuario
}

export default function ClientePaginaPlano({ usuario }: ClientePaginaPlanoProps) {
  return (
    <div className="bg-white dark:bg-slate-900 rounded-lg p-8 shadow-sm border border-gray-100 dark:border-slate-800 transition-colors">
      <h2 className="text-2xl font-bold text-gray-800 dark:text-white mb-6 transition-colors">
        Meu Plano
      </h2>
      
      <div className="space-y-4">
        <div className="p-4 bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-100 dark:border-indigo-900 transition-colors">
          <p className="text-sm text-indigo-800 dark:text-indigo-300 mb-1 transition-colors">
            Serviço Contratado
          </p>
          <p className="font-bold text-indigo-900 dark:text-indigo-100 text-lg transition-colors">
            {usuario.servicoContratado || 'Nenhum plano definido'}
          </p>
        </div>

        <div className="p-4 bg-gray-50 dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-700 transition-colors">
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-1 transition-colors">
            Dia do Vencimento
          </p>
          <p className="font-bold text-gray-800 dark:text-white text-lg transition-colors">
            Todo dia {usuario.diaVencimento || '--'}
          </p>
        </div>
      </div>
    </div>
  )
}
