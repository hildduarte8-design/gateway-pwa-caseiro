import React from 'react';
import { Tooltip } from './Tooltip';

interface GatewayStatusProps {
  token?: string;
  BACKEND_URL?: string;
}

export const GatewayStatus: React.FC<GatewayStatusProps> = () => {
  const status = 'online';
  
  const cores = {
    online: 'bg-emerald-500',
    warning: 'bg-amber-500',
    offline: 'bg-red-500',
  };

  return (
    // 🚀 Adicionamos o side="left" aqui para forçar o balão a abrir para a esquerda
    <Tooltip content="Gateway Asaas: Sincronizado (há 2 minutos)" side="left">
      <div className="flex items-center gap-2 px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 rounded-full cursor-pointer transition-colors whitespace-nowrap">
        <div className="relative flex h-2.5 w-2.5 flex-shrink-0">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${cores[status]} opacity-75`}></span>
          <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${cores[status]}`}></span>
        </div>
        <span className="text-[10px] font-bold text-white uppercase tracking-wider">
          Gateway Online
        </span>
      </div>
    </Tooltip>
  );
};
