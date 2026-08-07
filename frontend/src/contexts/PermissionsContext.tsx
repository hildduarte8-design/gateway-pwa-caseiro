import { createContext, useContext } from 'react';

const REGRAS = {
  admin: ['all'],
  gestor: ['all'],
  suporte: ['ver_clientes', 'criar_cliente', 'editar_cliente', 'reenviar_acesso'],
  financeiro: ['ver_dashboard', 'ver_financeiro']
};

const PermissionsContext = createContext<string[]>([]);

export const PermissionsProvider = ({ role, children }: { role: string | undefined, children: React.ReactNode }) => {
  const permissoes = REGRAS[role as keyof typeof REGRAS] || [];
  return <PermissionsContext.Provider value={permissoes}>{children}</PermissionsContext.Provider>;
};

export const useCan = () => {
  const permissoes = useContext(PermissionsContext);
  if (permissoes.includes('all')) return () => true;
  return (acao: string) => permissoes.includes(acao);
};
