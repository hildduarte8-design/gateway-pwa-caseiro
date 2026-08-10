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
    <Tooltip content="Gateway Asaas: Sincronizado (há 2 minutos)" side="left">
      {/* 
        Removido o fundo fixo branco/10, a borda grossa e o rounded-full pesado. 
        Agora usamos um hover sutil e transição limpa, sem efeito de "card dentro de card". 
      */}
      <div className="flex items-center gap-2 px-2.5 py-1 hover:bg-gray-200/60 dark:hover:bg-slate-800 rounded-lg cursor-pointer transition-colors whitespace-nowrap">
        <div className="relative flex h-2 w-2 flex-shrink-0">
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${cores[status]} opacity-75`}></span>
          <span className={`relative inline-flex rounded-full h-2 w-2 ${cores[status]}`}></span>
        </div>
        {/* Texto adaptável: Escuro no modo claro, branco no modo escuro */}
        <span className="text-[10px] font-bold text-gray-800 dark:text-white uppercase tracking-wider">
          Gateway Online
        </span>
      </div>
    </Tooltip>
  );
};
