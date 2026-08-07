import { createContext, useContext } from 'react';

// Exemplo de permissões que o usuário carrega no perfil
const PERMISSOES = {
  admin: ['deletar', 'editar_preco', 'ver_auditoria', 'criar_cliente'],
  suporte: ['ver_auditoria', 'criar_cliente'],
  financeiro: ['editar_preco']
};

const PermissionsContext = createContext<string[]>([]);

export const PermissionsProvider = ({ role, children }: { role: string, children: React.ReactNode }) => {
  const perms = PERMISSOES[role as keyof typeof PERMISSOES] || [];
  return <PermissionsContext.Provider value={perms}>{children}</PermissionsContext.Provider>;
};

export const useCan = () => {
  const perms = useContext(PermissionsContext);
  return (acao: string) => perms.includes(acao);
};
