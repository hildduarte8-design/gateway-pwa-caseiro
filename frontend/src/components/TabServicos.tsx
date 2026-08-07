import React, { useState, useEffect, useMemo } from 'react';
import { formatarValor, converterValorParaBackend } from '../utils/formatters';
import { ListaClientesServico } from './ListaClientesServico';
import EmptyState from './EmptyState';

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
  const [servicos, setServicos] = useState<Servico[]>(cacheServicosGlobal || []);
  const [carregando, setCarregando] = useState<boolean>(!cacheServicosGlobal);
  
  // UX Inteligente: Filtros e Paginação
  const [filtroBusca, setFiltroBusca] = useState('');
  const [paginaAtual, setPaginaAtual] = useState(1);
  const [itensPorPagina, setItensPorPagina] = useState(10);
  
  // Estados de UI
  const [mostrarFormNovoServico, setMostrarFormNovoServico] = useState(false);
  const [editando, setEditando] = useState<number | null>(null);
  const [servicoExpandido, setServicoExpandido] = useState<number | null>(null);
  const [salvando, setSalvando] = useState(false);

  const [formServico, setFormServico] = useState({
    nome: '',
    preco: '',
    descricao: '',
  });

  const buscarServicos = async (forcarAtualizacao = false) => {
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
      
      cacheServicosGlobal = data.data || [];
      setServicos(cacheServicosGlobal!);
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
    setSalvando(true);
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
      
      cacheServicosGlobal = novaLista;
      setServicos(novaLista);

      setFormServico({ nome: '', preco: '', descricao: '' });
      setMostrarFormNovoServico(false);
      onMensagem({ tipo: 'sucesso', texto: `Serviço "${data.data.nome}" criado com sucesso!` });
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message });
    } finally {
      setSalvando(false);
    }
  };

  const handleEditarServico = async (id: number) => {
    setSalvando(true);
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
      
      cacheServicosGlobal = novaLista;
      setServicos(novaLista);

      setEditando(null);
      setFormServico({ nome: '', preco: '', descricao: '' });
      onMensagem({ tipo: 'sucesso', texto: `Serviço atualizado!` });
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message });
    } finally {
      setSalvando(false);
    }
  };

  const handleDeletarServico = async (id: number, nome: string) => {
    if (!window.confirm(`Tem certeza que deseja excluir permanentemente o serviço "${nome}"?`)) return;
    try {
      const response = await fetch(`${BACKEND_URL}/api/servicos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.erro || 'Erro ao deletar serviço');

      const novaLista = servicos.filter((s) => s.id !== id);
      
      cacheServicosGlobal = novaLista;
      setServicos(novaLista);
      onMensagem({ tipo: 'sucesso', texto: 'Serviço deletado com sucesso!' });
    } catch (err: any) {
      onMensagem({ tipo: 'erro', texto: err.message });
    }
  };

  // ============================================================
  // 🔍 LÓGICA DE FILTRO E PAGINAÇÃO INTELIGENTE
  // ============================================================
  const servicosFiltrados = useMemo(() => {
    return servicos.filter((s) =>
      s.nome.toLowerCase().includes(filtroBusca.toLowerCase()) ||
      (s.descricao && s.descricao.toLowerCase().includes(filtroBusca.toLowerCase())) ||
      s.preco.toString().includes(filtroBusca)
    );
  }, [servicos, filtroBusca]);

  const totalPaginas = Math.ceil(servicosFiltrados.length / itensPorPagina) || 1;
  const indexInicio = (paginaAtual - 1) * itensPorPagina;
  const servicosPaginados = servicosFiltrados.slice(indexInicio, indexInicio + itensPorPagina);

  useEffect(() => { setPaginaAtual(1) }, [filtroBusca, itensPorPagina]);

  // A MÁGICA: Só mostra paginação se a empresa tiver mais que 10 serviços criados
  const precisaPaginacao = servicos.length > 10; 

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            📦 Planos e Serviços
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Cadastre os pacotes que serão vendidos e vinculados às assinaturas.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => buscarServicos(true)} disabled={carregando} className="px-4 py-2 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm disabled:opacity-50">
            {carregando ? '⏳...' : '🔄 Atualizar'}
          </button>
          {!mostrarFormNovoServico && editando === null && (
            <button onClick={() => setMostrarFormNovoServico(true)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm shadow-indigo-600/20">
              ➕ Novo Serviço
            </button>
          )}
        </div>
      </div>

      {/* Formulário de Criação (Card Destacado) */}
      {mostrarFormNovoServico && (
        <div className="bg-white dark:bg-slate-800 border border-indigo-100 dark:border-indigo-900/50 rounded-xl p-6 shadow-md ring-1 ring-indigo-50 dark:ring-indigo-900/20">
          <form onSubmit={handleCriarServico} className="space-y-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              ✨ Criar Novo Serviço
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Nome do Plano</label>
                <input type="text" required value={formServico.nome} onChange={(e) => setFormServico({ ...formServico, nome: e.target.value })} placeholder="Ex: Internet 500MB" className="w-full px-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none dark:text-white" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Valor Mensal (Mínimo R$ 15,00)</label>
                <input type="text" inputMode="numeric" required value={formServico.preco} onChange={(e) => setFormServico({ ...formServico, preco: formatarValor(e.target.value) })} placeholder="R$ 0,00" className="w-full px-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none dark:text-white font-medium text-indigo-600 dark:text-indigo-400" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">Descrição Comercial (Opcional)</label>
              <textarea value={formServico.descricao} onChange={(e) => setFormServico({ ...formServico, descricao: e.target.value })} placeholder="Detalhes do que está incluso neste pacote..." className="w-full px-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none dark:text-white" rows={2} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => { setMostrarFormNovoServico(false); setFormServico({ nome: '', preco: '', descricao: '' }); }} className="px-5 py-2 rounded-lg font-semibold text-sm text-gray-600 bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:hover:bg-slate-600 transition-colors">Cancelar</button>
              <button type="submit" disabled={salvando} className="px-5 py-2 rounded-lg font-semibold text-sm text-white bg-indigo-600 hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50">
                {salvando ? 'Salvando...' : 'Confirmar Criação'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Barra de Ferramentas (Toolbar) */}
      {!mostrarFormNovoServico && (
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white dark:bg-slate-800 p-4 border border-gray-100 dark:border-slate-700 rounded-xl shadow-sm">
          <div className="w-full sm:w-96 relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span className="text-gray-400">🔍</span>
            </div>
            <input
              type="text"
              placeholder="Buscar serviço por nome, preço..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-gray-900 dark:text-white"
              value={filtroBusca}
              onChange={(e) => setFiltroBusca(e.target.value)}
            />
          </div>

          {/* Oculta o seletor de limite se tiver poucos serviços */}
          {precisaPaginacao && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 w-full sm:w-auto">
              <span>Mostrar:</span>
              <select 
                value={itensPorPagina} 
                onChange={(e) => setItensPorPagina(Number(e.target.value))} 
                className="bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-600 rounded-lg p-1.5 focus:ring-indigo-500 outline-none cursor-pointer"
              >
                <option value={10}>10</option>
                <option value={30}>30</option>
                <option value={50}>50</option>
              </select>
            </div>
          )}
        </div>
      )}

      {/* Tabela Padrão Ouro */}
      {!mostrarFormNovoServico && (
        <div className="bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto min-h-[200px]">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-gray-200 dark:border-slate-700">
                  <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider w-1/3">Pacote</th>
                  <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Valor Mensal</th>
                  <th className="p-4 text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider text-right">Gestão</th>
                </tr>
              </thead>
              <tbody>
                {carregando ? (
                  <tr>
                    <td colSpan={3} className="p-8 text-center text-gray-500">Carregando serviços...</td>
                  </tr>
                ) : servicosPaginados.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="p-8">
                      <EmptyState icone={filtroBusca ? "🔍" : "📦"} titulo={filtroBusca ? "Nenhum pacote encontrado" : "Nenhum serviço cadastrado"} subtitulo={filtroBusca ? "Tente buscar por outro termo." : "Crie o primeiro serviço para começar a faturar."} />
                    </td>
                  </tr>
                ) : (
                  servicosPaginados.map((servico) => (
                    <React.Fragment key={servico.id}>
                      <tr className="border-b border-gray-200 dark:border-slate-700/50 hover:bg-gray-50 dark:hover:bg-slate-700/30 transition-colors group">
                        
                        {/* Se estiver editando, expande a linha (Inline Edit Padrão Ouro) */}
                        {editando === servico.id ? (
                          <td colSpan={3} className="p-4 bg-yellow-50/50 dark:bg-yellow-900/10">
                            <form onSubmit={(e) => { e.preventDefault(); handleEditarServico(servico.id); }} className="flex flex-col gap-3">
                              <div className="flex flex-col xl:flex-row gap-3">
                                <input required value={formServico.nome} onChange={(e) => setFormServico({ ...formServico, nome: e.target.value })} placeholder="Nome do Serviço" className="flex-1 px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-sm dark:bg-slate-800 dark:text-white focus:ring-2 focus:ring-yellow-500" />
                                <input required inputMode="numeric" value={formServico.preco} onChange={(e) => setFormServico({ ...formServico, preco: formatarValor(e.target.value) })} placeholder="R$ 0,00" className="w-full xl:w-40 px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-sm dark:bg-slate-800 dark:text-white font-bold text-yellow-700 dark:text-yellow-500 focus:ring-2 focus:ring-yellow-500" />
                                <input value={formServico.descricao} onChange={(e) => setFormServico({ ...formServico, descricao: e.target.value })} placeholder="Descrição (Opcional)" className="flex-1 px-3 py-2 border border-gray-300 dark:border-slate-600 rounded-lg text-sm dark:bg-slate-800 dark:text-white focus:ring-2 focus:ring-yellow-500" />
                                
                                <div className="flex gap-2 shrink-0">
                                  <button type="submit" disabled={salvando} className="bg-yellow-500 hover:bg-yellow-600 text-white text-sm font-bold px-4 py-2 rounded-lg shadow-sm disabled:opacity-50">{salvando ? '⏳' : 'Salvar'}</button>
                                  <button type="button" onClick={() => setEditando(null)} className="bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-slate-600 text-sm font-bold px-4 py-2 rounded-lg transition-colors">Cancelar</button>
                                </div>
                              </div>
                            </form>
                          </td>
                        ) : (
                          <>
                            {/* Coluna Nome/Descricao */}
                            <td className="p-4">
                              <p className="font-bold text-gray-900 dark:text-white text-base">{servico.nome}</p>
                              {servico.descricao && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{servico.descricao}</p>}
                            </td>
                            
                            {/* Coluna Preço */}
                            <td className="p-4">
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-800/50">
                                R$ {Number(servico.preco || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                            </td>

                            {/* Coluna Ações */}
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-2">
                                <button 
                                  onClick={() => setServicoExpandido(servicoExpandido === servico.id ? null : servico.id)} 
                                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors border ${servicoExpandido === servico.id ? 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/50 dark:text-indigo-300' : 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-900/30 dark:text-indigo-400 hover:bg-indigo-100'}`}
                                >
                                  {servicoExpandido === servico.id ? '⬆️ Ocultar Clientes' : '👥 Ver Clientes'}
                                </button>
                                <button 
                                  onClick={() => { setEditando(servico.id); setFormServico({ nome: servico.nome, preco: formatarValor(servico.preco.toString()), descricao: servico.descricao || '' }); }} 
                                  className="px-3 py-1.5 text-xs font-bold bg-amber-50 text-amber-700 rounded-lg hover:bg-amber-100 dark:bg-amber-900/30 dark:text-amber-400 border border-amber-100 dark:border-amber-800/50 transition-colors"
                                >
                                  ✏️ Editar
                                </button>
                                <button 
                                  onClick={() => handleDeletarServico(servico.id, servico.nome)} 
                                  className="px-3 py-1.5 text-xs font-bold bg-red-50 text-red-700 rounded-lg hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400 border border-red-100 dark:border-red-800/50 transition-colors"
                                >
                                  🗑️
                                </button>
                              </div>
                            </td>
                          </>
                        )}
                      </tr>

                      {/* Expansão para Lista de Clientes do Serviço */}
                      {servicoExpandido === servico.id && editando !== servico.id && (
                        <tr className="bg-slate-50 dark:bg-slate-900/50 border-b border-gray-200 dark:border-slate-700/50">
                          <td colSpan={3} className="p-0">
                            <div className="p-6 border-l-4 border-indigo-500">
                              <ListaClientesServico 
                                servicoId={servico.id} 
                                servicoNome={servico.nome}
                                token={token} 
                                BACKEND_URL={BACKEND_URL} 
                                onClose={() => setServicoExpandido(null)}
                              />
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Rodapé da Paginação (Smart: Só aparece se precisar) */}
          {precisaPaginacao && totalPaginas > 0 && (
            <div className="flex flex-col sm:flex-row justify-between items-center p-4 border-t border-gray-200 dark:border-slate-700 bg-gray-50/50 dark:bg-slate-800/50 gap-4">
              <span className="text-sm text-gray-600 dark:text-gray-400">
                Mostrando <span className="font-bold text-gray-900 dark:text-white">{servicosFiltrados.length === 0 ? 0 : indexInicio + 1}</span> até <span className="font-bold text-gray-900 dark:text-white">{Math.min(indexInicio + itensPorPagina, servicosFiltrados.length)}</span> de <span className="font-bold text-gray-900 dark:text-white">{servicosFiltrados.length}</span> pacotes
              </span>
              
              <div className="flex items-center gap-2">
                <button onClick={() => setPaginaAtual(prev => Math.max(prev - 1, 1))} disabled={paginaAtual === 1} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm">
                  Anterior
                </button>
                <span className="text-sm font-medium text-gray-600 dark:text-gray-400 px-2">
                  Página {paginaAtual} de {totalPaginas}
                </span>
                <button onClick={() => setPaginaAtual(prev => Math.min(prev + 1, totalPaginas))} disabled={paginaAtual === totalPaginas} className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-600 text-sm font-medium hover:bg-white dark:hover:bg-slate-700 disabled:opacity-50 transition-colors text-gray-700 dark:text-gray-300 shadow-sm">
                  Próxima
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
