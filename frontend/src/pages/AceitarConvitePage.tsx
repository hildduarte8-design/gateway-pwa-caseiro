import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
 
export default function AceitarConvitePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const token = searchParams.get('token');
 
  const handleRegistrar = async (e) => {
    e.preventDefault();
    setCarregando(true);
 
    try {
      const response = await fetch(`${API_URL}/auth/registrar-com-invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, email, senha })
      });
 
      if (response.ok) {
        showToast('Conta criada com sucesso!', 'success');
        navigate('/login');
      } else {
        const error = await response.json();
        showToast(error.erro || 'Erro ao criar conta', 'error');
      }
    } finally {
      setCarregando(false);
    }
  };
 
  return (
    <div className="max-w-md mx-auto p-6">
      <h1 className="text-2xl font-bold mb-4">Aceitar Convite</h1>
      <form onSubmit={handleRegistrar} className="space-y-4">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email"
          required
          className="w-full px-4 py-2 border rounded"
        />
        <input
          type="password"
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          placeholder="Senha"
          required
          className="w-full px-4 py-2 border rounded"
        />
        <button
          type="submit"
          disabled={carregando}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          {carregando ? 'Criando conta...' : 'Criar Conta'}
        </button>
      </form>
    </div>
  );
}
