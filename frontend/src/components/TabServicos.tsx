import React, { useState, useEffect } from 'react';
import { formatarValor, converterValorParaBackend } from '../utils/formatters';
import { ListaClientesServico } from './ListaClientesServico';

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

// ============================================================
// ⚡ CACHE GLOBAL PARA SERVIÇOS
// ============================================================
let cacheServicosGlobal: Servico[] | null = null;

export const TabServicos: React.FC<TabServicosProps> = ({ token, onMensagem, BACKEND_URL }) => {
  // Inicializa direto com o cache se houver, eliminando o atraso visual
  const [servicos, setServicos] = useState<Servico[]>(cacheServicosGlobal || []);
  const [carregando, setCarregando] = useState<boolean>(!cacheServicosGlobal);
  const [mostrarFormNovoServico, setMostrarFormNovoServico] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [servicoExpandido, setServicoExpandido] = useState<number | null>(null);

  const [formServico, setFormServico] = useState({
    nome: '',
    preco: '',
    descricao: '',
  });

  const buscarServicos = async (forcarAtualizacao = false) => {
    // Se já temos cache e não é um force-refresh, usa o cache silenciosamente
    if (!forcarAtualizacao && cacheServicosGlobal) {
      setServicos(cacheServicosGlobal);
      setCarregando(false);
      return;
    }

    setCarregando(true);
    try {
      const response = await fetch(`${BACKEND_URL}/api/servicos`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) throw new Error('Erro ao buscar serviços');
      const data = await response.json();
      const listaServicos = data.data || [];
      
      // Salva no cache global
      cacheServicosGlobal = listaServicos;
      setServicos(listaServicos);
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message || 'Erro ao buscar serviços' });
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    buscarServicos();
  }, []);

  const handleCriarServico = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const precoNumerico = Number(converterValorParaBackend(formServico.preco));
      if (precoNumerico < 15) {
        onMensagem({ tipo: 'erro', texto: 'O preço mínimo para recorrência no Asaas é R$ 15,00.' });
        return;
      }

      const response = await fetch(`${BACKEND_URL}/api/servicos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
      const novaLista = [data.data, ...servicos];
      
      // Atualiza o cache global
      cacheServicosGlobal = novaLista;
      setServicos(novaLista);

      setFormServico({ nome: '', preco: '', descricao: '' });
      setMostrarFormNovoServico(false);
      onMensagem({ tipo: 'sucesso', texto: `Serviço "${data.data.nome}" criado com sucesso!` });
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message });
    }
  };

  const handleEditarServico = async (id: number) => {
    try {
      const precoNumerico = Number(converterValorParaBackend(formServico.preco));
      if (precoNumerico < 15) {
        onMensagem({ tipo: 'erro', texto: 'O preço mínimo para recorrência no Asaas é R$ 15,00.' });
        return;
      }

      const response = await fetch(`${BACKEND_URL}/api/servicos/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
      const novaLista = servicos.map((s) => (s.id === id ? data.data : s));
      
      // Atualiza o cache global
      cacheServicosGlobal = novaLista;
      setServicos(novaLista);

      setEditando(null);
      setFormServico({ nome: '', preco: '', descricao: '' });
      onMensagem({ tipo: 'sucesso', texto: `Serviço atualizado!` });
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message });
    }
  };

  const handleDeletarServico = async (id: number) => {
    if (!window.confirm('Tem certeza que deseja deletar este serviço?')) return;
    try {
      const response = await fetch(`${BACKEND_URL}/api/servicos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.erro || 'Erro ao deletar serviço');

      const novaLista = servicos.filter((s) => s.id !== id);
      
      // Atualiza o cache global
      cacheServicosGlobal = novaLista;
      setServicos(novaLista);

      onMensagem({ tipo: 'sucesso', texto: 'Serviço deletado com sucesso!' });
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message });
    }
  };

  const toggleClientes = (id: number) => {
    setServicoExpandido(servicoExpandido === id ? null : id);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">⚙️ Serviços</h2>
        <div className="flex gap-2">
          <button onClick={() => buscarServicos(true)} className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 transition-colors">
            🔄 Atualizar
          </button>
          {!mostrarFormNovoServico && editando === null && (
            <button onClick={() => setMostrarFormNovoServico(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-4 py-2 rounded-lg transition">
              ➕ Adicionar
            </button>
          )}
        </div>
      </div>

      {mostrarFormNovoServico && (
        <form onSubmit={handleCriarServico} className="p-4 bg-indigo-50 dark:bg-indigo-900/20 border-2 border-indigo-200 dark:border-indigo-800/50 rounded-lg space-y-3">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">➕ Novo Serviço</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">Nome do Serviço</label>
              <input type="text" required value={formServico.nome} onChange={(e) => setFormServico({ ...formServico, nome: e.target.value })} className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">Preço (Mínimo R$ 15,00)</label>
              <input type="text" inputMode="numeric" required value={formServico.preco} onChange={(e) => setFormServico({ ...formServico, preco: formatarValor(e.target.value) })} className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">Descrição</label>
            <textarea value={formServico.descricao} onChange={(e) => setFormServico({ ...formServico, descricao: e.target.value })} className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:outline-none" rows={2} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 rounded-lg transition">Salvar</button>
            <button type="button" onClick={() => { setMostrarFormNovoServico(false); setFormServico({ nome: '', preco: '', descricao: '' }); }} className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-semibold py-2 rounded-lg transition">Cancelar</button>
          </div>
        </form>
      )}

      {editando !== null && (
        <form onSubmit={(e) => { e.preventDefault(); handleEditarServico(editando); }} className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-200 dark:border-yellow-800/50 rounded-lg space-y-3">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">✏️ Editando Serviço</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">Nome</label>
              <input type="text" required value={formServico.nome} onChange={(e) => setFormServico({ ...formServico, nome: e.target.value })} className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:outline-none" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">Preço (Mínimo R$ 15,00)</label>
              <input type="text" inputMode="numeric" required value={formServico.preco} onChange={(e) => setFormServico({ ...formServico, preco: formatarValor(e.target.value) })} className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-600 dark:text-gray-400 mb-1">Descrição</label>
            <textarea value={formServico.descricao} onChange={(e) => setFormServico({ ...formServico, descricao: e.target.value })} className="w-full px-3 py-2 border-2 border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-lg focus:outline-none" rows={2} />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="flex-1 bg-yellow-600 hover:bg-yellow-700 text-white font-semibold py-2 rounded-lg transition">Salvar Mudanças</button>
            <button type="button" onClick={() => { setEditando(null); setFormServico({ nome: '', preco: '', descricao: '' }); }} className="flex-1 bg-gray-400 hover:bg-gray-500 text-white font-semibold py-2 rounded-lg transition">Cancelar</button>
          </div>
        </form>
      )}

      {servicos.length > 0 && !mostrarFormNovoServico && editando === null && (
        <div className="space-y-3">
          {servicos.map((servico) => (
            <div key={servico.id} className="p-4 bg-white dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg transition">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{servico.nome}</h3>
                  <p className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">
                    R$ {Number(servico.preco || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  {servico.descricao && <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{servico.descricao}</p>}
                </div>
                <div className="flex gap-2 flex-wrap">
                  <button onClick={() => toggleClientes(servico.id)} className="bg-indigo-50 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300 font-semibold px-3 py-2 rounded-lg hover:bg-indigo-100 transition">
                    👥 Clientes
                  </button>
                  <button onClick={() => { setEditando(servico.id); setFormServico({ nome: servico.nome, preco: formatarValor(servico.preco.toString()), descricao: servico.descricao || '' }); }} className="bg-yellow-500 hover:bg-yellow-600 text-white font-semibold px-3 py-2 rounded-lg transition">✏️ Editar</button>
                  <button onClick={() => handleDeletarServico(servico.id)} className="bg-red-500 hover:bg-red-600 text-white font-semibold px-3 py-2 rounded-lg transition">🗑️ Deletar</button>
                </div>
              </div>

              {servicoExpandido === servico.id && (
                <ListaClientesServico 
                  servicoId={servico.id} 
                  servicoNome={servico.nome}
                  token={token} 
                  BACKEND_URL={BACKEND_URL} 
                  onClose={() => setServicoExpandido(null)}
                />
              )}
            </div>
          ))}
        </div>
      )}

      {carregando && <div className="text-center text-gray-600 dark:text-gray-400">⏳ Carregando serviços...</div>}
    </div>
  );
};
