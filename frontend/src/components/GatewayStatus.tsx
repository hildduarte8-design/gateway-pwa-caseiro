import { useState, useEffect } from 'react';
import { Tooltip } from './Tooltip';

interface GatewayStatusProps {
  token: string;
  BACKEND_URL: string;
}

export const GatewayStatus: React.FC<GatewayStatusProps> = ({ token, BACKEND_URL }) => {
  const [status, setStatus] = useState<'online' | 'warning' | 'offline'>('online');
  const [ultimaSinc, setUltimaSinc] = useState<string>('há 2 minutos');

  // Na vida real, você buscaria isso da API: /api/admin/gateway/status
  // Por enquanto, estruturado para ser fácil de integrar:
  useEffect(() => {
    // Simulação de verificação
    const interval = setInterval(() => {
      // Aqui entraria sua chamada fetch para verificar o status
      // setStatus('online'); 
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const cores = {
    online: 'bg-emerald-500',
    warning: 'bg-amber-500',
    offline: 'bg-red-500',
  };

  return (
    <Tooltip content={`Gateway Asaas: ${status === 'online' ? 'Sincronizado' : 'Falha na conexão'} (${ultimaSinc})`}>
      <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-full cursor-pointer hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
        <div className={`relative flex h-2.5 w-2.5`}>
          <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${cores[status]} opacity-75`}></span>
          <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${cores[status]}`}></span>
        </div>
        <span className="text-[10px] font-bold text-gray-600 dark:text-gray-400 uppercase tracking-wider">
          Gateway {status === 'online' ? 'Online' : status === 'warning' ? 'Atenção' : 'Offline'}
        </span>
      </div>
    </Tooltip>
  );
};
