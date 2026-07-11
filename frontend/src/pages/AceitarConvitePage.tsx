import { THEME } from '../config/theme';
import { useState } from 'react';
import { useToast } from '../contexts/ToastContext';

interface AceitarConvitePageProps {
  token: string;
  onConcluido: () => void;
}

export default function AceitarConvitePage({ token, onConcluido }: AceitarConvitePageProps) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const { mostrarToast } = useToast();

  const handleRegistrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/auth/registrar-com-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, email, senha })
      });

      if (response.ok) {
        mostrarToast('Conta criada com sucesso! Faça login.', 'sucesso');
        onConcluido(); // Redireciona de volta para o login limpando a URL
      } else {
        const error = await response.json();
        mostrarToast(error.erro || 'Erro ao criar conta', 'erro');
      }
    } catch (err) {
      console.error(err);
      mostrarToast('Erro de conexão com o servidor.', 'erro');
    } finally {
      setCarregando(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900 p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-800 p-8 rounded-xl shadow-lg border border-gray-100 dark:border-slate-700">
        
        <div className="text-center mb-8">
          <span className="text-5xl mb-4 block">👑</span>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-wider">
            Aceitar Convite
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2 text-sm">
            Defina sua senha de acesso ao {THEME.appName}
          </p>
        </div>

        <form onSubmit={handleRegistrar} className="space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Seu Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Digite o email do convite"
              required
              className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-white transition-colors"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-1">
              Criar Senha
            </label>
            <input
              type="password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="Digite uma senha segura"
              required
              className="w-full px-4 py-3 bg-gray-50 dark:bg-slate-900 border border-gray-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-900 dark:text-white transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={carregando}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex justify-center items-center gap-2 mt-4"
          >
            {carregando ? '⏳ Ativando Conta...' : 'Ativar Conta VIP'}
          </button>
        </form>
      </div>
    </div>
  );
}
