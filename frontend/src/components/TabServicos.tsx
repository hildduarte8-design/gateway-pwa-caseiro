import React, { useState, useEffect } from 'react';
import { formatarValor, converterValorParaBackend } from '../utils/formatters';

interface Servico {
  id: number;
  nome: string;
  preco: number;
  descricao?: string;
  ativo: boolean;
  criado_em: string;
}

interface TabServicosProps {
  token: string;
  onMensagem: (msg: any) => void;
  BACKEND_URL: string;
}

export const TabServicos: React.FC<TabServicosProps> = ({ token, onMensagem, BACKEND_URL }) => {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [mostrarFormNovoServico, setMostrarFormNovoServico] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);

  const [formServico, setFormServico] = useState({
    nome: '',
    preco: '',
    descricao: '',
  });

  // ============ BUSCAR SERVIÇOS ============
  const buscarServicos = async () => {
    setCarregando(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/servicos`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) throw new Error('Erro ao buscar serviços');

      const data = await response.json();
      setServicos(data.data || []);
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao buscar serviços' });
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    buscarServicos();
  }, []);

  // ============ CRIAR SERVIÇO ============
  const handleCriarServico = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formServico.nome.trim() || !formServico.preco) {
      onMensagem({ tipo: 'erro', texto: 'Nome e preço são obrigatórios' });
      return;
    }

    try {
      // Converte o valor formatado (ex: "57,90") para formato numérico do backend (57.90)
      const precoNumerico = Number(converterValorParaBackend(formServico.preco));

      const response = await fetch(`${BACKEND_URL}/api/servicos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome: formServico.nome,
          preco: precoNumerico,
          descricao: formServico.descricao || null,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.erro || 'Erro ao criar serviço');
      }

      const data = await response.json();
      setServicos([data.data, ...servicos]);
      setFormServico({ nome: '', preco: '', descricao: '' });
      setMostrarFormNovoServico(false);
      onMensagem({ tipo: 'sucesso', texto: `Serviço "${data.data.nome}" criado com sucesso!` });
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message });
    }
  };

  // ============ EDITAR SERVIÇO ============
  const handleEditarServico = async (id: number) => {
    if (!formServico.nome.trim() || !formServico.preco) {
      onMensagem({ tipo: 'erro', texto: 'Nome e preço são obrigatórios' });
      return;
    }

    try {
      const precoNumerico = Number(converterValorParaBackend(formServico.preco));

      const response = await fetch(`${BACKEND_URL}/api/servicos/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nome: formServico.nome,
          preco: precoNumerico,
          descricao: formServico.descricao || null,
          ativo: true,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.erro || 'Erro ao editar serviço');
      }

      const data = await response.json();
      setServicos(servicos.map((s) => (s.id === id ? data.data : s)));
      setEditando(null);
      setFormServico({ nome: '', preco: '', descricao: '' });
      onMensagem({ tipo: 'sucesso', texto: `Serviço "${data.data.nome}" atualizado!` });
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message });
    }
  };

  // ============ DELETAR SERVIÇO ============
  const handleDeletarServico = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja deletar este serviço?')) return;

    try {
      const response = await fetch(`${BACKEND_URL}/api/servicos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.erro || 'Erro ao deletar serviço');
      }

      setServicos(servicos.filter((s) => s.id !== id));
      onMensagem({ tipo: 'sucesso', texto: 'Serviço deletado com sucesso!' });
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message });
    }
  };

  const handleEditar = (servico: Servico) => {
    setEditando(servico.id);
    setFormServico({
      nome: servico.nome,
      preco: formatarValor(servico.preco.toString()),
      descricao: servico.descricao || '',
    });
  };

  const cancelarEdicao = () => {
    setEditando(null);
    setFormServico({ nome: '', preco: '', descricao: '' });
  };

  return (
    <div className="space-y-4">
      {/* ============ HEADER ============ */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">⚙️ Serviços</h2>
        {!mostrarFormNovoServico && editando === null && (
          <button
            onClick={() => setMostrarFormNovoServico(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-lg transition"
          >
            ➕ Adicionar Serviço
          </button>
        )}
      </div>

      {/* ============ ESTADO VAZIO ============ */}
      {servicos.length === 0 && !mostrarFormNovoServico && (
        <div className="p-6 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-800/50 rounded-lg text-center">
          <p className="text-lg font-semibold text-blue-900 dark:text-blue-200 mb-2">
            📌 Nenhum serviço criado ainda
          </p>
          <p className="text-blue-700 dark:text-blue-300 mb-4">
            Para atribuir serviços aos clientes, você precisa criar pelo menos um aqui!
          </p>
          <p className="text-sm text-blue-600 dark:text-blue-400 mb-4">
            <strong>Exemplos de serviços:</strong> Consultoria (R$ 200/mês), Suporte Premium (R$ 150/mês), Auditoria (R$ 300/mês)
          </p>
          <button
            onClick={() => setMostrarFormNovoServico(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-lg transition"
          >
            Criar Primeiro Serviço →
          </button>
        </div>
      )}

      {/* ============ FORMULÁRIO NOVO SERVIÇO ============ */}
      {mostrarFormNovoServico && (
        <form onSubmit={handleCriarServico} className="p-4 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-200 dark:border-indigo-800/50 rounded-lg space-y-3">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">➕ Novo Serviço</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">
                Nome do Serviço
              </label>
              <input
                type="text"
                required
                placeholder="Ex: Consultoria"
                value={formServico.nome}
                onChange={(e) => setFormServico({ ...formServico, nome: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">
                Preço (R$)
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                placeholder="0,00"
                value={formServico.preco}
                onChange={(e) => setFormServico({ ...formServico, preco: formatarValor(e.target.value) })}
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">
              Descrição (opcional)
            </label>
            <textarea
              placeholder="Descreva o que este serviço inclui..."
              value={formServico.descricao}
              onChange={(e) => setFormServico({ ...formServico, descricao: e.target.value })}
              className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:border-indigo-500 focus:outline-none"
              rows={3}
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-lg transition"
            >
              ✅ Criar Serviço
            </button>
            <button
              type="button"
              onClick={() => {
                setMostrarFormNovoServico(false);
                setFormServico({ nome: '', preco: '', descricao: '' });
              }}
              className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-semibold py-2 rounded-lg transition"
            >
              ❌ Cancelar
            </button>
          </div>
        </form>
      )}

      {/* ============ FORMULÁRIO EDIÇÃO ============ */}
      {editando !== null && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleEditarServico(editando);
          }}
          className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-200 dark:border-yellow-800/50 rounded-lg space-y-3"
        >
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">✏️ Editando Serviço</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">
                Nome
              </label>
              <input
                type="text"
                required
                value={formServico.nome}
                onChange={(e) => setFormServico({ ...formServico, nome: e.target.value })}
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:border-yellow-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">
                Preço (R$)
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={formServico.preco}
                onChange={(e) => setFormServico({ ...formServico, preco: formatarValor(e.target.value) })}
                placeholder="0,00"
                className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg text-base focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">
              Descrição
            </label>
            <textarea
              value={formServico.descricao}
              onChange={(e) => setFormServico({ ...formServico, descricao: e.target.value })}
              className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:border-yellow-500 focus:outline-none"
              rows={3}
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white font-semibold py-2 rounded-lg transition"
            >
              ✅ Salvar Mudanças
            </button>
            <button
              type="button"
              onClick={cancelarEdicao}
              className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-semibold py-2 rounded-lg transition"
            >
              ❌ Cancelar
            </button>
          </div>
        </form>
      )}

      {/* ============ LISTA DE SERVIÇOS ============ */}
      {servicos.length > 0 && !mostrarFormNovoServico && editando === null && (
        <div className="space-y-2">
          {servicos.map((servico) => (
            <div
              key={servico.id}
              className="p-4 bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg flex items-center justify-between hover:border-indigo-400 dark:hover:border-indigo-600 transition"
            >
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{servico.nome}</h3>
                <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                  R$ {Number(servico.preco || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
                {servico.descricao && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{servico.descricao}</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEditar(servico)}
                  className="bg-yellow-500 hover:bg-yellow-600 text-white font-semibold px-4 py-2 rounded-lg transition"
                >
                  ✏️ Editar
                </button>
                <button
                  onClick={() => handleDeletarServico(servico.id)}
                  className="bg-red-500 hover:bg-red-600 text-white font-semibold px-4 py-2 rounded-lg transition"
                >
                  🗑️ Deletar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {carregando && (
        <div className="text-center text-gray-600 dark:text-gray-400">
          ⏳ Carregando serviços...
        </div>
      )}
    </div>
  );
};
