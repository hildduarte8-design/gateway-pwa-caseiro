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
