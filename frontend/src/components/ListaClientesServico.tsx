import React, { useState, useEffect } from 'react';

interface ClienteVinculado {
  id: number;
  nome: string;
  telefone: string;
  dia_vencimento: number;
}

interface ListaClientesServicoProps {
  servicoId: number;
  servicoNome: string;
  token: string;
  BACKEND_URL: string;
  onClose: () => void;
}

export const ListaClientesServico: React.FC<ListaClientesServicoProps> = ({ 
  servicoId, 
  servicoNome,
  token, 
  BACKEND_URL, 
  onClose 
}) => {
  const [clientes, setClientes] = useState<ClienteVinculado[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const buscarClientes = async () => {
      setCarregando(true);
      try {
        const response = await fetch(`${BACKEND_URL}/api/servicos/${servicoId}/clientes`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!response.ok) throw new Error('Falha ao buscar clientes');
        const data = await response.json();
        setClientes(data.data || []);
      } catch (err: any) {
        setErro('Erro ao carregar clientes deste serviço.');
      } finally {
        setCarregando(false);
      }
    };
    buscarClientes();
  }, [servicoId, token, BACKEND_URL]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[85vh]">
        
        {/* Header do Modal */}
        <div className="flex justify-between items-center p-5 border-b border-gray-200 dark:border-slate-700">
          <div>
            <div className="flex items-center gap-3">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">👥 Clientes</h3>
              {/* Contagem Total de Clientes em destaque */}
              {!carregando && !erro && (
                <span className="bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 text-sm font-bold px-3 py-1 rounded-full">
                  Total: {clientes.length}
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 font-medium mt-1">Serviço: {servicoNome}</p>
          </div>
          <button 
            onClick={onClose}
            className="text-gray-400 hover:text-red-500 transition text-2xl font-bold"
          >
            &times;
          </button>
        </div>

        {/* Corpo do Modal */}
        <div className="p-5 overflow-y-auto">
          {carregando ? (
            <div className="text-center py-8 text-gray-500">
              ⏳ Carregando clientes...
            </div>
          ) : erro ? (
            <div className="text-center py-8 text-red-500">
              ❌ {erro}
            </div>
          ) : clientes.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500 italic mb-2">Nenhum cliente ativo utilizando este serviço no momento.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {clientes.map((cli) => (
                <div key={cli.id} className="flex justify-between items-center bg-gray-50 dark:bg-slate-900/50 p-3 rounded-lg border border-gray-100 dark:border-slate-700/50 hover:border-indigo-300 dark:hover:border-indigo-600 transition">
                  <div className="flex-1">
                    <span className="block font-semibold text-gray-800 dark:text-white text-base">{cli.nome}</span>
                    <span className="block text-xs text-gray-500 mt-1">📞 {cli.telefone || 'Não informado'}</span>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-end">
                      <span className="text-xs text-gray-400 mb-1">Vencimento</span>
                      <span className="text-xs font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full shadow-sm">
                        Dia {cli.dia_vencimento || '—'}
                      </span>
                    </div>
                    
                    {/* Botão com a setinha */}
                    <button 
                      onClick={() => {
                        alert(`No futuro, isso levará para o painel do cliente ID: ${cli.id}`);
                        // Aqui entrará a função de mudar de aba
                      }}
                      className="p-2 text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 bg-gray-200 dark:bg-slate-700 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 rounded-full transition"
                      title="Ir para o perfil do cliente"
                    >
                      ➡️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer do Modal */}
        <div className="p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50 flex justify-end">
          <button 
            onClick={onClose}
            className="px-5 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-800 dark:text-white rounded-lg font-semibold transition"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
