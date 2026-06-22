export interface Cobranca {
  id: number;
  valor: number;
  vencimento: string;
  status: 'PENDENTE' | 'PAGA';
  descricao: string;
}

export interface Usuario {
  id: number;
  email: string;
  nome: string;
  role: 'gestor' | 'cliente';
}

export interface NotificacaoStatus {
  ativada: boolean;
  mensagem: string;
}
