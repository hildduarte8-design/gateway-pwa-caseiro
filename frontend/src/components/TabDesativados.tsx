import { useState, useEffect } from 'react'
import EmptyState from './EmptyState'
import ModalReativarAssinatura from './ModalReativarAssinatura'

interface ClienteAdmin {
  id: number
  nome: string
  email: string | null
  telefone: string
  servicoContratado: string | null
  deletadoEm?: string | null
  diaVencimento?: number | null
}

interface TabDesativadosProps {
  token: string
  onMensagem: (msg: { tipo: 'erro' | 'sucesso'; texto: string }) => void
  onUpdateAnalytics: () => void
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:3333'

export default function TabDesativados({ token, onMensagem, onUpdateAnalytics }: TabDesativadosProps) {
  const [clientesDesativados, setClientesDesativados] = useState<ClienteAdmin[]>([])
  const [carregandoDesativados, setCarregandoDesativados] = useState(false)
  const [filtroBusca, setFiltroBusca] = useState('')
  const [paginaAtual, setPaginaAtual] = useState(1)
  const itensPorPagina = 5

  // Cliente selecionado pra reativar (abre o modal)
  const [clienteParaReativar, setClienteParaReativar] = useState<ClienteAdmin | null>(null)
  
  // Controle de carregamento para a exclusão
  const [isExpurgando, setIsExpurgando] = useState<number | null>(null)

  // ============ BUSCA DE DESATIVADOS ============
  const buscarClientesDesativados = async () => {
    setCarregandoDesativados(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/clientes-desativados`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        const data = await res.json()
        setClientesDesativados(data.data || [])
      }
    } catch (err) {
      console.error('Erro ao buscar desativados:', err)
    } finally {
      setCarregandoDesativados(false)
    }
  }

  useEffect(() => {
    buscarClientesDesativados()
  }, [])

  // ============ APÓS REATIVAR COM SUCESSO ============
  const handleReativarSucesso = async () => {
    onMensagem({ tipo: 'sucesso', texto: `Cliente reativado com sucesso!` })
    await buscarClientesDesativados()
    onUpdateAnalytics()
  }

  // ============ EXPURGAR CLIENTE (LGPD) ============
  const handleExpurgarCliente = async (cliente: ClienteAdmin) => {
    const confirmacao = window.confirm(
      `ATENÇÃO: Você está prestes a aplicar o Direito ao Esquecimento (LGPD) para "${cliente.nome}".\n\nIsso irá apagar permanentemente os acessos do cliente e anonimizar seus dados pessoais no banco de dados. Esta ação NÃO tem volta.\n\nDeseja prosseguir?`
    );

    if (!confirmacao) return;

    setIsExpurgando(cliente.id);

    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/clientes/${cliente.id}/purge`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      const data = await res.json();

      if (res.ok) {
        onMensagem({ tipo: 'sucesso', texto: data.message || 'Cliente excluído permanentemente.' });
        await buscarClientesDesativados();
      } else {
        onMensagem({ tipo: 'erro', texto: data.message || 'Erro ao expurgar cliente.' });
      }
    } catch (error) {
      console.error('Erro no expurgo:', error);
      onMensagem({ tipo: 'erro', texto: 'Falha de conexão ao tentar expurgar cliente.' });
    } finally {
      setIsExpurgando(null);
    }
  }

  // ============ FILTRO E PAGINAÇÃO ============
  const clientesFiltrados = clientesDesativados.filter((c) =>
    c.nome.toLowerCase().includes(filtroBusca.toLowerCase()) ||
    (c.email && c.email.toLowerCase().includes(filtroBusca.toLowerCase())) ||
    c.telefone.includes(filtroBusca)
  )
  const totalPaginas = Math.ceil(clientesFiltrados.length / itensPorPagina) || 1
  const clientesPaginados = clientesFiltrados.slice(
    (paginaAtual - 1) * itensPorPagina,
    paginaAtual * itensPorPagina
  )

  return (
    <div className="mt-4">
      <div className="flex justify-between items-center mb-4 flex-wrap gap-4">
        <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">Clientes Desativados</h3>
        <button 
          onClick={buscarClientesDesativados} 
          className="text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors"
        >
          Atualizar
        </button>
      </div>

      {carregandoDesativados ? (
        <p className="text-gray-500">Carregando...</p>
      ) : clientesDesativados.length === 0 ? (
        <EmptyState icone="✅" titulo="Nenhum cliente desativado" subtitulo="Clientes removidos aparecerão aqui." />
      ) : (
        <>
          {/* ============ BARRA DE BUSCA ============ */}
          <div className="mb-6">
            <input
              type="text"
              placeholder="Buscar por nome, email ou telefone..."
              className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-800 border-2 border-gray-200 dark:border-slate-700 rounded-lg text-sm focus:border-indigo-500 outline-none transition-all text-gray-900 dark:text-white"
              value={filtroBusca}
              onChange={(e) => {
                setFiltroBusca(e.target.value)
                setPaginaAtual(1)
              }}
            />
          </div>

          {/* ============ LISTAGEM ============ */}
          {clientesFiltrados.length === 0 ? (
            <EmptyState icone="🔍" titulo="Nenhum encontrado" subtitulo="Tente outro termo." />
          ) : (
            <>
              <div className="space-y-4">
                {clientesPaginados.map((cliente) => (
                  <div key={cliente.id} className="border-2 border-gray-100 dark:border-slate-800 rounded-lg p-4 bg-gray-50 dark:bg-slate-800/40">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <p className="font-bold text-gray-800 dark:text-white">{cliente.nome}</p>
                        <p className="text-sm text-gray-500">{cliente.email}</p>
                        <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                          <span>{cliente.telefone || '—'}</span>
                          <span className="ml-4">{cliente.servicoContratado || '—'}</span>
                          {cliente.deletadoEm && (
                            <span className="ml-4 text-red-500 dark:text-red-400">
                              Desativado em {new Date(cliente.deletadoEm).toLocaleDateString('pt-BR')}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 flex-wrap">
                        <button
                          onClick={() => setClienteParaReativar(cliente)}
                          disabled={isExpurgando === cliente.id}
                          className="bg-green-50 text-green-700 text-xs font-semibold px-3 py-2 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50"
                        >
                          ↩️ Reativar
                        </button>
                        <button
                          onClick={() => handleExpurgarCliente(cliente)}
                          disabled={isExpurgando === cliente.id}
                          className="bg-red-50 text-red-700 text-xs font-semibold px-3 py-2 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
                        >
                          {isExpurgando === cliente.id ? '⏳ Apagando...' : '🗑️ Excluir: LGPD'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* ============ PAGINAÇÃO ============ */}
              {totalPaginas > 1 && (
                <div className="flex justify-center gap-3 mt-8">
                  <button 
                    disabled={paginaAtual === 1} 
                    onClick={() => setPaginaAtual((p) => p - 1)} 
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors"
                  >
                    Anterior
                  </button>
                  <span className="text-sm font-bold text-gray-600">
                    Pág {paginaAtual} de {totalPaginas}
                  </span>
                  <button 
                    disabled={paginaAtual === totalPaginas} 
                    onClick={() => setPaginaAtual((p) => p + 1)} 
                    className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg disabled:opacity-50 hover:bg-indigo-100 transition-colors"
                  >
                    Próxima
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* ============ MODAL: REATIVAR COM NOVO DIA ============ */}
      {clienteParaReativar && (
        <ModalReativarAssinatura
          clienteId={clienteParaReativar.id}
          clienteNome={clienteParaReativar.nome}
          diaAtual={clienteParaReativar.diaVencimento ?? null}
          token={token}
          onReativar={handleReativarSucesso}
          onFechar={() => setClienteParaReativar(null)}
          loading={false}
        />
      )}
    </div>
  )
}
