import { useState } from 'react';

interface PrimeiroAcessoModalProps {
  token: string;
  onSenhaTrocada: () => void;
}

export default function PrimeiroAcessoModal({ token, onSenhaTrocada }: PrimeiroAcessoModalProps) {
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErro('');

    if (novaSenha.length < 8) {
      setErro('A senha precisa ter no mínimo 8 caracteres.');
      return;
    }
    if (novaSenha !== confirmarSenha) {
      setErro('As senhas não coincidem.');
      return;
    }

    setCarregando(true);
    try {
      const resp = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/trocar-senha-inicial`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ novaSenha }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErro(data.erro || 'Erro ao trocar senha.');
        setCarregando(false);
        return;
      }
      onSenhaTrocada();
    } catch {
      setErro('Não foi possível conectar ao servidor.');
      setCarregando(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm mx-4 p-6">
        <h2 className="text-lg font-semibold mb-1">Bem-vindo(a)!</h2>
        <p className="text-sm text-gray-500 mb-4">
          Por segurança, defina uma senha nova antes de continuar. Esta é uma etapa obrigatória do seu primeiro acesso.
        </p>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="text-sm font-medium text-gray-700">Nova senha</label>
            <input
              type="password"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="Mínimo 8 caracteres"
              autoFocus
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700">Confirmar senha</label>
            <input
              type="password"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              className="mt-1 w-full border rounded-lg px-3 py-2 text-sm"
              placeholder="Repita a senha"
            />
          </div>

          {erro && <p className="text-sm text-red-600">{erro}</p>}

          <button
            type="submit"
            disabled={carregando}
            className="w-full bg-black text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50"
          >
            {carregando ? 'Salvando...' : 'Definir senha e continuar'}
          </button>
        </form>
      </div>
    </div>
  );
}
