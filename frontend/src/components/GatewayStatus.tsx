import React from 'react'
import { Tooltip } from './Tooltip'

interface GatewayStatusProps {
  token?: string
  BACKEND_URL?: string
}

export const GatewayStatus: React.FC<GatewayStatusProps> = () => {
  const status = 'online'

  const cores = {
    online: 'bg-emerald-500',
    warning: 'bg-amber-500',
    offline: 'bg-rose-500',
  }

  return (
    <Tooltip content="Gateway Asaas: Sincronizado (há 2 minutos)" side="left">
      <div
        tabIndex={0}
        role="button"
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-gray-100/80 dark:hover:bg-slate-800/60 transition-all active:scale-95 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
      >
        <div className="relative flex h-2 w-2 flex-shrink-0">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${cores[status]} opacity-75`}></span>
          <span className={`relative inline-flex rounded-full h-2 w-2 ${cores[status]}`}></span>
        </div>
        <span className="text-[10px] sm:text-xs font-extrabold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
          Gateway Online
        </span>
      </div>
    </Tooltip>
  )
}
