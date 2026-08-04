import { useState } from 'react';

interface PrimeiroAcessoModalProps {
  token: string;
  onSenhaTrocada: () => void;
}

export default function PrimeiroAcessoModal({ token, onSenhaTrocada }: PrimeiroAcessoModalProps) {
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [aceiteTermos, setAceiteTermos] = useState(false); // ✅ Novo estado para LGPD (C-04)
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
    // ✅ Validação do consentimento LGPD
    if (!aceiteTermos) {
      setErro('Você deve aceitar os Termos de Uso e a Política de Privacidade para continuar.');
      return;
    }

    setCarregando(true);
    try {
      const resp = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/definir-senha-inicial`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // Opcional: mantemos o header caso queira, mas o body vai carregar os dados
          Authorization: `Bearer ${token}`, 
        },
        // ✅ ADICIONADO O TOKEN AQUI NO BODY PARA O ZOD VALIDAR CORRETAMENTE
        body: JSON.stringify({ token, novaSenha, aceiteTermos }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setErro(data.message || data.erro || 'Erro ao definir senha.');
        setCarregando(false);
        return;
      }
      onSenhaTrocada();
    } catch {
      setErro('Não foi possível conectar ao servidor.');
      setCarregando(false);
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

          {/* ✅ Checkbox de Consentimento LGPD (C-04) */}
          <div className="flex items-start gap-2 pt-1">
            <input
              type="checkbox"
              id="aceiteTermos"
              checked={aceiteTermos}
              onChange={(e) => setAceiteTermos(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-gray-300 text-black focus:ring-black cursor-pointer"
            />
            <label htmlFor="aceiteTermos" className="text-xs text-gray-600 leading-relaxed cursor-pointer">
              Li e concordo com os{' '}
              <span className="text-indigo-600 font-medium underline">Termos de Uso</span> e a{' '}
              <span className="text-indigo-600 font-medium underline">Política de Privacidade</span> em conformidade com a LGPD.
            </label>
          </div>

          {erro && <p className="text-sm text-red-600 mt-1">{erro}</p>}

          <button
            type="submit"
            disabled={carregando}
            className="w-full bg-black text-white rounded-lg py-2 text-sm font-medium disabled:opacity-50 mt-2"
          >
            {carregando ? 'Salvando...' : 'Definir senha e continuar'}
          </button>
        </form>
      </div>
    </div>
  );
}
