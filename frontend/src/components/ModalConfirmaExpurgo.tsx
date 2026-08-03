import React, { useState } from 'react';

interface ModalConfirmaExpurgoProps {
  clienteId: number;
  clienteNome: string;
  isOpen: boolean;
  onClose: () => void;
  onExpurgoCompleto?: () => void; // Callback após sucesso (pra recarregar lista)
  token: string;
}

const BACKEND_URL = import.meta.env.VITE_API_URL || 'https://gateway-backend-imperial.onrender.com';

export const ModalConfirmaExpurgo: React.FC<ModalConfirmaExpurgoProps> = ({
  clienteId,
  clienteNome,
  isOpen,
  onClose,
  onExpurgoCompleto,
  token,
}) => {
  const [etapa, setEtapa] = useState<'confirmacao1' | 'confirmacao2' | 'carregando' | 'sucesso' | 'erro'>(
    'confirmacao1'
  );
  const [textoConfirmacao, setTextoConfirmacao] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  const handleConfirmacao1 = () => {
    // Primeira confirmação: usuário clica em "Sim, Continuar"
    setEtapa('confirmacao2');
    setTextoConfirmacao('');
  };

  const handleConfirmacao2 = async () => {
    // Segunda confirmação: usuário digitou "EXPURGAR"
    if (textoConfirmacao !== 'EXPURGAR') {
      setErro('Você precisa digitar "EXPURGAR" para confirmar.');
      return;
    }

    setEtapa('carregando');
    setErro('');

    try {
      // Chamada DELETE para backend
      const response = await fetch(`${BACKEND_URL}/api/admin/clientes/${clienteId}/purge`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` // 👈 O Vercel agora vai ver que você usou o token!
        },
      });

      // Leitura segura do JSON para não quebrar a tela (Tratamento do "Unexpected end of JSON")
      const text = await response.text();
      let data: any = {};
      try {
        data = text ? JSON.parse(text) : {};
      } catch (e) {
        throw new Error(`Resposta inválida do servidor (Status ${response.status})`);
      }

      if (!response.ok) {
        throw new Error(data.error || data.message || 'Erro ao expurgar cliente');
      }

      setEtapa('sucesso');
      setMensagem(data.message || 'Cliente expurgado com sucesso!');

      // Callback após 2 segundos (para o usuário ler a mensagem)
      setTimeout(() => {
        onClose();
        setEtapa('confirmacao1');
        setTextoConfirmacao('');
        onExpurgoCompleto?.();
      }, 2000);
    } catch (err: any) {
      setEtapa('erro');
      setErro(err.message || 'Erro ao expurgar cliente');
    }
  };

  const handleCancelar = () => {
    setEtapa('confirmacao1');
    setTextoConfirmacao('');
    setErro('');
    setMensagem('');
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full mx-4">
        {/* ========== ETAPA 1: Confirmação Inicial ========== */}
        {etapa === 'confirmacao1' && (
          <div className="p-6">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 mx-auto mb-4">
              <span className="text-2xl">⚠️</span>
            </div>

            <h2 className="text-xl font-bold text-center text-gray-900 mb-2">
              Expurgar Cliente Permanentemente?
            </h2>

            <p className="text-gray-600 text-center mb-4">
              Você está prestes a <strong>DELETAR PERMANENTEMENTE</strong> todos os dados do cliente:
            </p>

            <div className="bg-red-50 border border-red-200 rounded p-3 mb-6">
              <p className="font-semibold text-red-900">{clienteNome}</p>
              <p className="text-sm text-red-700 mt-1">ID: {clienteId}</p>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded p-3 mb-6">
              <p className="text-sm text-yellow-800">
                <strong>⚠️ AVISO:</strong> Esta ação é <strong>IRREVERSÍVEL</strong>. Uma vez executada, não será
                possível recuperar os dados do cliente.
              </p>
              <p className="text-sm text-yellow-800 mt-2">
                ✅ Sua matrícula e histórico de faturas serão <strong>preservados</strong> para rastreabilidade
                fiscal.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleCancelar}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmacao1}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition"
              >
                Sim, Continuar
              </button>
            </div>
          </div>
        )}

        {/* ========== ETAPA 2: Confirmação Dupla (Digite EXPURGAR) ========== */}
        {etapa === 'confirmacao2' && (
          <div className="p-6">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 mx-auto mb-4">
              <span className="text-2xl">🔒</span>
            </div>

            <h2 className="text-xl font-bold text-center text-gray-900 mb-2">
              Confirmação Final Obrigatória
            </h2>

            <p className="text-gray-600 text-center mb-4">
              Para confirmar o expurgo, digite <strong>"EXPURGAR"</strong> no campo abaixo:
            </p>

            <input
              type="text"
              value={textoConfirmacao}
              onChange={(e) => {
                setTextoConfirmacao(e.target.value);
                setErro('');
              }}
              placeholder='Digite "EXPURGAR"'
              className="w-full px-4 py-2 border border-gray-300 rounded-lg mb-4 font-mono text-center"
              autoFocus
            />

            {erro && (
              <div className="bg-red-50 border border-red-200 rounded p-3 mb-4">
                <p className="text-sm text-red-800">{erro}</p>
              </div>
            )}

            <div className="bg-red-50 border border-red-200 rounded p-3 mb-6">
              <p className="text-sm text-red-800">
                <strong>ÚLTIMA AVISO:</strong> Após clicar em "Expurgar", não haverá volta. Todos os dados do
                cliente <strong>{clienteNome}</strong> serão deletados permanentemente.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleCancelar}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 transition"
              >
                Cancelar
              </button>
              <button
                onClick={handleConfirmacao2}
                disabled={textoConfirmacao !== 'EXPURGAR'}
                className={`flex-1 px-4 py-2 rounded-lg font-medium transition ${
                  textoConfirmacao === 'EXPURGAR'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                🗑️ Expurgar
              </button>
            </div>
          </div>
        )}

        {/* ========== ETAPA 3: Carregando ========== */}
        {etapa === 'carregando' && (
          <div className="p-6 text-center">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 mx-auto mb-4">
              <span className="text-2xl animate-spin">⏳</span>
            </div>
            <p className="text-gray-600 font-medium">Expurgando dados do cliente...</p>
          </div>
        )}

        {/* ========== ETAPA 4: Sucesso ========== */}
        {etapa === 'sucesso' && (
          <div className="p-6 text-center">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-green-100 mx-auto mb-4">
              <span className="text-2xl">✅</span>
            </div>
            <h2 className="text-lg font-bold text-green-900 mb-2">Expurgo Concluído!</h2>
            <p className="text-gray-600 mb-4">{mensagem}</p>
            <p className="text-sm text-gray-500">Redirecionando...</p>
          </div>
        )}

        {/* ========== ETAPA 5: Erro ========== */}
        {etapa === 'erro' && (
          <div className="p-6">
            <div className="flex items-center justify-center w-12 h-12 rounded-full bg-red-100 mx-auto mb-4">
              <span className="text-2xl">❌</span>
            </div>
            <h2 className="text-lg font-bold text-red-900 text-center mb-2">Erro ao Expurgar</h2>
            <div className="bg-red-50 border border-red-200 rounded p-3 mb-4">
              <p className="text-sm text-red-800">{erro}</p>
            </div>
            <button
              onClick={handleCancelar}
              className="w-full px-4 py-2 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 transition"
            >
              Fechar
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
