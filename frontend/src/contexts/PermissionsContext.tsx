import { createContext, useContext } from 'react';
import { useAuth } from './AuthContext'; // Importa o seu AuthContext

const REGRAS = {
  admin: ['all'],
  gestor: ['all'],
  suporte: ['ver_clientes', 'criar_cliente', 'editar_cliente', 'reenviar_acesso'],
  financeiro: ['ver_dashboard', 'ver_financeiro']
};

const PermissionsContext = createContext<string[]>([]);

export const PermissionsProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth(); // Pega o usuário logado automaticamente!
  
  // Se não tem usuário, não tem permissão nenhuma
  const permissoes = REGRAS[user?.role as keyof typeof REGRAS] || [];
  
  return <PermissionsContext.Provider value={permissoes}>{children}</PermissionsContext.Provider>;
};

export const useCan = () => {
  const permissoes = useContext(PermissionsContext);
  // Helper que retorna true se tiver 'all' ou a ação específica
  return (acao: string) => permissoes.includes('all') || permissoes.includes(acao);
};
