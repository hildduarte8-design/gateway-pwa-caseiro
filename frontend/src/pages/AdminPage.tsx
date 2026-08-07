import React, { useState, useCallback } from 'react';
import TabAuditoria from '../components/TabAuditoria';
import TabDesativados from '../components/TabDesativados';
import TabClientes from '../components/TabClientes';
import { TabServicos } from '../components/TabServicos'; 

interface AdminPageProps {
  token?: string;
}

// ============================================================
// Variável de ambiente necessária para a TabServicos
// ============================================================
const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333';

export const AdminPage: React.FC<AdminPageProps> = ({ token }) => {
  const [state, setState] = useState<'clientes' | 'auditoria' | 'desativados' | 'servicos'>('clientes');
  const [mensagem, setMensagem] = useState('');
  const [tipoMensagem, setTipoMensagem] = useState<'sucesso' | 'erro' | 'info'>('info');

  // ============================================================
  // Callback para mensagens globais
  // ============================================================
  const onMensagem = useCallback((msg: string, tipo: 'sucesso' | 'erro' | 'info' = 'info') => {
    setMensagem(msg);
    setTipoMensagem(tipo);
    setTimeout(() => setMensagem(''), 3000);
  }, []);

  // ============================================================
  // Callback exigido pelas abas para atualizar o Analytics
  // ============================================================
  const handleUpdateAnalytics = useCallback(() => {
    // Pode ficar vazio, serve apenas para satisfazer a tipagem das abas
    console.log('Analytics atualizado');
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
        
        {/* TAB: CLIENTES */}
        {state === 'clientes' && (
          <TabClientes 
            token={token || ''} 
            onUpdateAnalytics={handleUpdateAnalytics}
          />
        )}

        {/* TAB: DESATIVADOS */}
        {state === 'desativados' && (
          <TabDesativados 
            token={token || ''} 
            onMensagem={(msg: { tipo: 'erro' | 'sucesso'; texto: string }) => onMensagem(msg.texto, msg.tipo)}
            onUpdateAnalytics={handleUpdateAnalytics}
          />
        )}

        {/* TAB: AUDITORIA */}
        {state === 'auditoria' && (
          <TabAuditoria token={token || ''} />
        )}

        {/* TAB: SERVIÇOS */}
        {state === 'servicos' && (
          <TabServicos 
            token={token || ''} 
            onMensagem={(msg: any) => onMensagem(msg.texto || msg, msg.tipo || 'info')}
            BACKEND_URL={BACKEND_URL}
          />
        )}
      </div>
    </div>
  );
};

export default AdminPage;
