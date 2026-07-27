import React, { useState, useEffect } from 'react';

interface ClienteVinculado {
  id: number;
  nome: string;
  telefone: string;
  dia_vencimento: number;
}

interface ListaClientesServicoProps {
  servicoId: number;
  token: string;
  BACKEND_URL: string;
}

export const ListaClientesServico: React.FC<ListaClientesServicoProps> = ({ servicoId, token, BACKEND_URL }) => {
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

  if (carregando) return <p className="text-xs text-gray-500 mt-4">⏳ Carregando clientes...</p>;
  if (erro) return <p className="text-xs text-red-500 mt-4">{erro}</p>;
  if (clientes.length === 0) return <p className="text-xs text-gray-500 italic mt-4">Nenhum cliente ativo utilizando este serviço no momento.</p>;

  return (
    <div className="mt-4 pt-4 border-t-2 border-gray-100 dark:border-slate-700">
      <h4 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3">👥 Clientes vinculados:</h4>
      <div className="space-y-2">
        {clientes.map((cli) => (
          <div key={cli.id} className="flex justify-between items-center bg-gray-50 dark:bg-slate-900 p-2 rounded-lg border border-gray-200 dark:border-slate-700 text-sm">
            <div>
              <span className="font-semibold text-gray-800 dark:text-white">{cli.nome}</span>
              <span className="text-gray-500 ml-2">({cli.telefone || 'Sem tel'})</span>
            </div>
            <span className="text-xs font-semibold bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 px-2 py-1 rounded">
              Dia {cli.dia_vencimento || '—'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
