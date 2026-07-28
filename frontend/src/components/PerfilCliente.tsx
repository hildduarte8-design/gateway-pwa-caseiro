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
  deletado_em?: string | null;
  asaasCustomerId?: string | null;
}

interface PerfilClienteProps {
  cliente: Cliente;
  onVoltar: () => void;
  token: string;
  BACKEND_URL: string;
}

// Função helper para mascarar CPF/CNPJ
const mascararCPFouCNPJ = (valor: string): string => {
  if (!valor) return '';
  const limpo = valor.replace(/\D/g, '');
  
  // Se é CPF (11 dígitos)
  if (limpo.length === 11) {
    return `${limpo.substring(0, 3)}.${limpo.substring(3, 6)}.${limpo.substring(6, 9)}-**`;
  }
  
  // Se é CNPJ (14 dígitos)
  if (limpo.length === 14) {
    return `${limpo.substring(0, 2)}.${limpo.substring(2, 5)}.${limpo.substring(5, 8)}/****-**`;
  }
  
  return valor;
};

export const PerfilCliente: React.FC<PerfilClienteProps> = ({ cliente, onVoltar, token, BACKEND_URL }) => {
  const [faturas, setFaturas] = useState<any[]>([]);
  const [carregandoFaturas, setCarregandoFaturas] = useState(true);
  const [revelarCPF, setRevelarCPF] = useState(false);
  const [timeoutRevelarCPF, setTimeoutRevelarCPF] = useState<NodeJS.Timeout | null>(null);

  // Exemplo de busca de faturas do Asaas para preencher os dados reais no futuro
  useEffect(() => {
    const buscarFaturasAsaas = async () => {
      if (!cliente.asaasCustomerId) {
        setCarregandoFaturas(false);
        return;
      }
      try {
        const res = await fetch(`${BACKEND_URL}/api/admin/clientes/${cliente.id}/faturas`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          setFaturas(data.data || []);
        }
      } catch (err) {
        console.error('Erro ao buscar faturas:', err);
      } finally {
        setCarregandoFaturas(false);
      }
    };
    buscarFaturasAsaas();
  }, [cliente.id, cliente.asaasCustomerId, token, BACKEND_URL]);

  // Limpar timeout ao desmontar componente
  useEffect(() => {
    return () => {
      if (timeoutRevelarCPF) {
        clearTimeout(timeoutRevelarCPF);
      }
    };
  }, [timeoutRevelarCPF]);

  const revelarDadosSensiveis = async () => {
    const confirmado = window.confirm(
      '⚠️ Mostrar CPF/CNPJ completo?\n\nEsta ação será registrada em auditoria. O dado será ocultado automaticamente em 30 segundos.'
    );

    if (!confirmado) return;

    try {
      // Registrar em auditoria
      await fetch(`${BACKEND_URL}/api/admin/clientes/${cliente.id}/registrar-visualizacao-cpf`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }).catch(() => {
        // Não interrompe se falhar — apenas registra no console
        console.error('Aviso: Não foi possível registrar em auditoria');
      });
    } catch (err) {
      console.error('Erro ao registrar auditoria:', err);
    }

    // Revelar CPF
    setRevelarCPF(true);

    // Auto-ocultar após 30 segundos
    if (timeoutRevelarCPF) {
      clearTimeout(timeoutRevelarCPF);
    }
    const novoTimeout = setTimeout(() => {
      setRevelarCPF(false);
    }, 30000);
    setTimeoutRevelarCPF(novoTimeout);
  };

  const dataEntrada = cliente.criado_em ? new Date(cliente.criado_em).toLocaleDateString('pt-BR') : '—';
  const servicoNome = cliente.servicoContratado || cliente.servico_contratado || 'Personalizado';
  const vencimento = cliente.diaVencimento || cliente.dia_vencimento || '—';
  const valor = Number(cliente.valorMensalidade || cliente.valor_mensalidade || 0);
  const estaAtivo = !cliente.deletado_em;
  const cpfCnpjValor = cliente.cpfCnpj || cliente.cpf_cnpj;

  // Cálculos gerenciais baseados nas faturas reais ou estimadas
  const faturasPagas = faturas.filter(f => f.status === 'RECEIVED' || f.status === 'CONFIRMED');
  const totalPagoLTV = faturasPagas.reduce((acc, f) => acc + (f.value || valor), 0);

  return (
    <div className="space-y-6 pb-12 animate-fade-in">
      {/* Barra de Navegação Superior da Página */}
      <div className="flex items-center justify-between bg-white dark:bg-slate-800 p-4 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
        <button 
          onClick={onVoltar}
          className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-800 transition"
        >
          ⬅️ Voltar para a lista de clientes
        </button>
        <span className="text-xs font-semibold px-3 py-1 bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300 rounded-full">
          Painel de Gestão do Cliente
        </span>
      </div>

      {/* 1. Cabeçalho (Header) Principal */}
      <div className="bg-gradient-to-r from-indigo-900 to-slate-900 text-white rounded-2xl p-6 shadow-lg flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-extrabold tracking-tight">{cliente.nome}</h2>
          <p className="text-indigo-200 mt-1 text-sm md:text-base">
            📧 {cliente.email || 'Sem e-mail cadastrado'} | 📞 {cliente.telefone || 'Não informado'}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* ✅ STATUS CONDICIONAL: Verde se ativo, Vermelho se inativo */}
          {estaAtivo ? (
            <span className="bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 shadow-sm">
              🟢 Cliente Ativo
            </span>
          ) : (
            <span className="bg-red-500/20 border border-red-400/30 text-red-300 px-4 py-2 rounded-xl font-bold text-sm flex items-center gap-2 shadow-sm">
              🔴 Cliente Inativo
            </span>
          )}
        </div>
      </div>

      {/* 2. Cards de Resumo (Visão Gerencial / Raio-X) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">🗓️ Cliente Desde</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{dataEntrada}</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">📦 Serviço Ativo</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white truncate">{servicoNome}</p>
          <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold mt-1">R$ {valor.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} / mês</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">✅ Faturas Pagas</p>
          <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{faturasPagas.length} mensalidade(s)</p>
        </div>

        <div className="bg-white dark:bg-slate-800 p-5 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">💰 LTV (Total Gerado)</p>
          <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
            R$ {totalPagoLTV.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
        </div>
      </div>

      {/* 3. O Corpo da Página (Layout Dividido: Cadastrais à esquerda, Financeiro à direita/inferior) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Bloco Esquerdo: Dados Cadastrais e Configurações */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 space-y-4 lg:col-span-1">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white border-b border-gray-100 dark:border-slate-700 pb-3">
            📋 Dados Cadastrais
          </h3>
          
          <div className="space-y-3 text-sm">
            <div>
              <span className="block text-gray-400 text-xs font-semibold mb-1">CPF / CNPJ</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-medium text-gray-800 dark:text-gray-200">
                  {revelarCPF 
                    ? (cpfCnpjValor || 'Não informado')
                    : (cpfCnpjValor ? mascararCPFouCNPJ(cpfCnpjValor) : 'Não informado')
                  }
                </span>
                {cpfCnpjValor && !revelarCPF && (
                  <button
                    onClick={revelarDadosSensiveis}
                    title="Mostrar CPF/CNPJ completo (registrado em auditoria)"
                    className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 transition text-lg"
                  >
                    👁️
                  </button>
                )}
                {revelarCPF && (
                  <span className="text-xs text-amber-600 dark:text-amber-400 font-bold">
                    (ocultando em 30s)
                  </span>
                )}
              </div>
            </div>
            <div>
              <span className="block text-gray-400 text-xs font-semibold">Dia de Vencimento</span>
              <span className="font-medium text-gray-800 dark:text-gray-200">Todo dia {vencimento}</span>
            </div>
            <div>
              <span className="block text-gray-400 text-xs font-semibold">ID Asaas Customer</span>
              <span className="font-mono text-xs text-gray-500 truncate block">{cliente.asaasCustomerId || 'Não integrado'}</span>
            </div>
          </div>
        </div>

        {/* Bloco Direito: A Máquina Financeira (Asaas) */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700 overflow-hidden lg:col-span-2 flex flex-col">
          <div className="p-6 border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900/50 flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">📄 Histórico de Faturas (Asaas)</h3>
              <p className="text-xs text-gray-500 mt-0.5">Acompanhe os pagamentos e gere links de cobrança manual.</p>
            </div>
          </div>

          <div className="p-6 flex-1 flex flex-col justify-center items-center">
            {carregandoFaturas ? (
              <p className="text-sm text-gray-500">⏳ Consultando Asaas...</p>
            ) : faturas.length === 0 ? (
              <div className="text-center py-6">
                <p className="text-gray-500 italic text-sm mb-1">Nenhuma fatura encontrada para este cliente no momento.</p>
                <p className="text-xs text-gray-400">As cobranças recorrentes geradas no Asaas aparecerão listadas aqui.</p>
              </div>
            ) : (
              <div className="w-full space-y-2">
                {/* Tabela de faturas será renderizada aqui quando integrada */}
                {faturas.map((fatura, idx) => (
                  <div key={idx} className="flex justify-between text-sm p-3 bg-gray-50 dark:bg-slate-900/30 rounded-lg border border-gray-100 dark:border-slate-700">
                    <span className="font-medium text-gray-700 dark:text-gray-300">{fatura.description || 'Cobrança'}</span>
                    <span className="text-gray-600 dark:text-gray-400">R$ {Number(fatura.value || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    <span className={`text-xs font-bold ${fatura.status === 'RECEIVED' || fatura.status === 'CONFIRMED' ? 'text-emerald-600 dark:text-emerald-400' : 'text-orange-600 dark:text-orange-400'}`}>
                      {fatura.status === 'RECEIVED' || fatura.status === 'CONFIRMED' ? '✅ Pago' : '⏳ Pendente'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>

      {/* 4. Seção Futura / Expansões (Anotações, Logs, etc.) */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-gray-200 dark:border-slate-700">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">📝 Anotações e Histórico Interno</h3>
        <p className="text-sm text-gray-400 italic">Espaço reservado para futuras anotações sobre o cliente (ex: recados, combinações de pagamento, etc).</p>
      </div>
    </div>
  );
};
