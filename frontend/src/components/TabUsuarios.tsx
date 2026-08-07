import { useState, useEffect } from 'react'
import { useToast } from '../contexts/ToastContext'
import EmptyState from './EmptyState'

interface UsuarioSistema {
  id: number
  nome: string
  email: string
  role: 'admin' | 'gestor' | 'suporte' | 'financeiro'
  ativo?: boolean
}

interface TabUsuariosProps {
  token: string
  BACKEND_URL: string
}

export default function TabUsuarios({ token, BACKEND_URL }: TabUsuariosProps) {
  const { mostrarToast } = useToast()
  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([])
  const [carregando, setCarregando] = useState(false)
  const [salvandoId, setSalvandoId] = useState<number | null>(null)

  const buscarUsuarios = async () => {
    setCarregando(true)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/usuarios`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) throw new Error('Falha ao carregar usuários')
      const data = await res.json()
      setUsuarios(data.data || [])
    } catch (err: any) {
      mostrarToast(err.message || 'Erro ao buscar usuários', 'erro')
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    buscarUsuarios()
  }, [])

  const alterarRole = async (userId: number, novoRole: string) => {
    setSalvandoId(userId)
    try {
      const res = await fetch(`${BACKEND_URL}/api/admin/usuarios/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ role: novoRole })
      })

      if (!res.ok) {
        const erroData = await res.json().catch(() => ({}))
        throw new Error(erroData.message || 'Erro ao atualizar permissão')
      }

      mostrarToast('Permissão atualizada com sucesso!', 'sucesso')
      // Atualiza o estado localmente sem precisar recarregar tudo
      setUsuarios(prev => prev.map(u => u.id === userId ? { ...u, role: novoRole as any } : u))
    } catch (err: any) {
      mostrarToast(err.message, 'erro')
    } finally {
      setSalvandoId(null)
    }
  }

  return (
    <div className="space-y-4 mt-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-gray-700 dark:text-gray-300">👥 Gestão de Equipe e Permissões</h3>
        <button 
          onClick={buscarUsuarios} 
          className="text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-slate-800 px-3 py-1.5 rounded-lg hover:bg-indigo-100 transition-colors"
        >
          🔄 Atualizar
        </button>
      </div>

      {carregando ? (
        <p className="text-gray-500">Carregando usuários...</p>
      ) : usuarios.length === 0 ? (
        <EmptyState icone="👥" titulo="Nenhum usuário encontrado" subtitulo="Os operadores do sistema aparecerão aqui." />
      ) : (
        <div className="space-y-3">
          {usuarios.map((user) => (
            <div key={user.id} className="p-4 bg-white dark:bg-slate-800 border-2 border-gray-100 dark:border-slate-700 rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p className="font-bold text-gray-900 dark:text-white text-base">{user.nome}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">Cargo / Função:</span>
                <select
                  value={user.role}
                  disabled={salvandoId === user.id}
                  onChange={(e) => alterarRole(user.id, e.target.value)}
                  className="px-3 py-1.5 bg-gray-50 dark:bg-slate-700 border-2 border-gray-200 dark:border-slate-600 rounded-lg text-sm font-bold text-indigo-600 dark:text-indigo-400 outline-none focus:border-indigo-500 disabled:opacity-50 transition"
                >
                  <option value="admin">👑 Administrador (Total)</option>
                  <option value="gestor">🛡️ Gestor (Total)</option>
                  <option value="suporte">🛠️ Suporte (Operacional)</option>
                  <option value="financeiro">💰 Financeiro (Caixa)</option>
                </select>

                {salvandoId === user.id && (
                  <span className="text-xs text-indigo-500 animate-pulse font-bold">Salvando...</span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
