import React, { useState, useEffect } from 'react';

interface Cliente {
  id: number;
  nome: string;
  email: string | null;
  telefone: string;
  cpfCnpj?: string | null;
  cpf_cnpj?: string | null;
  diaVencimento?: number | null;
  dia_vencimento?: number | null;
  servicoContratado?: string | null;
  servico_contratado?: string | null;
  valorMensalidade?: number | string | null;
  valor_mensalidade?: number | string | null;
  criado_em?: string;
}

interface PerfilClienteProps {
  cliente: Cliente;
  onVoltar: () => void;
  token: string;
  BACKEND_URL: string;
}

export const PerfilCliente: React.FC<PerfilClienteProps> = ({ cliente, onVoltar, token, BACKEND_URL }) => {
  const [carregandoFaturas, setCarregandoFaturas] = useState(false);

  // Exemplo de uso futuro para o Asaas (mantém o token e BACKEND_URL úteis para o TypeScript)
  useEffect(() => {
    if (!token || !BACKEND_URL) return;
    setCarregandoFaturas(false);
  }, [cliente.id, token, BACKEND_URL]);

  const dataEntrada = cliente.criado_em ? new Date(cliente.criado_em).toLocaleDateString('pt-BR') : '—';
  const servicoNome = cliente.servicoContratado || cliente.servico_contratado || 'Personalizado';
  const vencimento = cliente.diaVencimento || cliente.dia_vencimento || '—';
  const valor = cliente.valorMensalidade || cliente.valor_mensalidade || 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Botão Voltar */}
      <button 
        onClick={onVoltar}
        className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-semibold hover:text-indigo-800 transition"
      >
        ⬅️ Voltar para a lista
      </button>

      {/* Cabeçalho do Cliente */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 shadow-sm border border-gray-200 dark:border-slate-700 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">{cliente.nome}</h2>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            📧 {cliente.email || 'Sem e-mail'} | 📞 {cliente.telefone || 'Não informado'}
          </p>
        </div>
        <div className="flex gap-2">
          <span className="bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-400 px-4 py-2 rounded-lg font-bold">
            🟢 Ativo
          </span>
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
          <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold mb-1">🗓️ Cliente Desde</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">{dataEntrada}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
          <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold mb-1">📦 Serviço Atual</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">{servicoNome}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
          <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold mb-1">📅 Vencimento</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white">Dia {vencimento}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
          <p className="text-sm text-gray-500 dark:text-gray-400 font-semibold mb-1">💰 Mensalidade</p>
          <p className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
            R$ {Number(valor || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* Bloco de Mensalidades (Asaas) */}
      <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden">
        <div className="p-5 border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white">📄 Histórico Financeiro (Asaas)</h3>
          <p className="text-sm text-gray-500 mt-1">Faturas e cobranças vinculadas a este cliente.</p>
        </div>
        <div className="p-8 text-center">
          {carregandoFaturas ? (
            <p className="text-gray-500">⏳ Buscando faturas no Asaas...</p>
          ) : (
            <p className="text-gray-400 italic">Nenhuma fatura listada no momento.</p>
          )}
        </div>
      </div>
    </div>
  );
};
