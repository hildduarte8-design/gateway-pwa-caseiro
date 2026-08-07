import React, { useState, useCallback } from 'react';
import TabAuditoria from '../components/TabAuditoria';
import TabDesativados from '../components/TabDesativados';
import TabClientes from '../components/TabClientes';
import { TabServicos } from '../components/TabServicos'; 

interface AdminPageProps {
  token?: string;
}

// ============================================================
// ✅ CACHE: Estrutura pra armazenar dados
// ============================================================
interface CacheData {
  data: any[];
  timestamp: number;
  ttl: number;
}

interface CacheStore {
  clientes: CacheData | null;
  desativados: CacheData | null;
  auditoria: CacheData | null;
  servicos: CacheData | null;
}

export const AdminPage: React.FC<AdminPageProps> = ({ token }) => {
  const [state, setState] = useState<'clientes' | 'auditoria' | 'desativados' | 'servicos'>('clientes');
  const [mensagem, setMensagem] = useState('');
  const [tipoMensagem, setTipoMensagem] = useState<'sucesso' | 'erro' | 'info'>('info');

  const [cache, setCache] = useState<CacheStore>({
    clientes: null,
    desativados: null,
    auditoria: null,
    servicos: null,
  });

  const isCacheValid = useCallback((cacheData: CacheData | null, ttlMinutos: number = 10): boolean => {
    if (!cacheData) return false;
    const agora = Date.now();
    const ttlMs = ttlMinutos * 60 * 1000;
    return agora - cacheData.timestamp < ttlMs;
  }, []);

  const fetchComCache = useCallback(
    async (endpoint: string, cacheKey: keyof CacheStore, ttlMinutos: number = 10) => {
      if (isCacheValid(cache[cacheKey], ttlMinutos)) {
        return cache[cacheKey]?.data;
      }
      try {
        const response = await fetch(endpoint, {
          headers: { Authorization: `Bearer ${token || ''}` },
        });
        if (!response.ok) throw new Error(`Erro: ${response.status}`);
        const result = await response.json();
        const data = result.data || [];
        setCache((prev) => ({
          ...prev,
          [cacheKey]: { data, timestamp: Date.now(), ttl: ttlMinutos * 60 * 1000 },
        }));
        return data;
      } catch (erro: any) {
        onMensagem(`Erro ao carregar dados`, 'erro');
        return [];
      }
    },
    [cache, isCacheValid, token]
  );

  const onMensagem = useCallback((msg: string, tipo: 'sucesso' | 'erro' | 'info' = 'info') => {
    setMensagem(msg);
    setTipoMensagem(tipo);
    setTimeout(() => setMensagem(''), 3000);
  }, []);

  const invalidarCache = useCallback((chave: keyof CacheStore) => {
    setCache((prev) => ({ ...prev, [chave]: null }));
  }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-900">
      {/* ============ HEADER ============ */}
      <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Administração</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Gerencie clientes, auditoria e configurações do sistema
          </p>
        </div>
      </div>

      {/* ============ MENSAGEM ============ */}
      {mensagem && (
        <div
          className={`max-w-7xl mx-auto mt-4 px-4 py-3 rounded-lg font-medium text-sm ${
            tipoMensagem === 'sucesso'
              ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
              : tipoMensagem === 'erro'
              ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
              : 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400'
          }`}
        >
          {mensagem}
        </div>
      )}

      {/* ============ NAVEGAÇÃO DE ABAS ============ */}
      <div className="bg-white dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex gap-1 overflow-x-auto">
            <button
              onClick={() => setState('clientes')}
              className={`px-4 py-3 font-medium text-sm transition border-b-2 whitespace-nowrap ${
                state === 'clientes'
                  ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300'
              }`}
            >
              👥 Clientes
            </button>

            <button
              onClick={() => setState('desativados')}
              className={`px-4 py-3 font-medium text-sm transition border-b-2 whitespace-nowrap ${
                state === 'desativados'
                  ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300'
              }`}
            >
              ❌ Desativados
            </button>

            <button
              onClick={() => setState('auditoria')}
              className={`px-4 py-3 font-medium text-sm transition border-b-2 whitespace-nowrap ${
                state === 'auditoria'
                  ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300'
              }`}
            >
              📋 Auditoria
            </button>

            <button
              onClick={() => setState('servicos')}
              className={`px-4 py-3 font-medium text-sm transition border-b-2 whitespace-nowrap ${
                state === 'servicos'
                  ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400'
                  : 'border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-300'
              }`}
            >
              ⚙️ Serviços
            </button>
          </div>
        </div>
      </div>

      {/* ============ CONTEÚDO ============ */}
      <div className="max-w-7xl mx-auto">
        
        {/* TAB: CLIENTES (Removido os props que a interface não aceita) */}
        {state === 'clientes' && (
          <TabClientes token={token || ''} />
        )}

        {/* TAB: DESATIVADOS (Ajustado o formato da mensagem para o objeto que ele espera) */}
        {state === 'desativados' && (
          <TabDesativados 
            token={token || ''} 
            onMensagem={(msg: { tipo: 'erro' | 'sucesso'; texto: string }) => onMensagem(msg.texto, msg.tipo)}
          />
        )}

        {/* TAB: AUDITORIA */}
        {state === 'auditoria' && (
          <TabAuditoria token={token || ''} />
        )}

        {/* TAB: SERVIÇOS (Idem ao desativados) */}
        {state === 'servicos' && (
          <TabServicos 
            token={token || ''} 
            onMensagem={(msg: any) => onMensagem(msg.texto || msg, msg.tipo || 'info')}
          />
        )}
      </div>
    </div>
  );
};

export default AdminPage;
