export interface Cobranca {
  id: number
  clienteId?: number
  descricao: string
  valor: number
  vencimento: string
  status: 'PENDENTE' | 'PAGA' | 'ATRASADA' | 'CANCELADA'
  checkoutUrl?: string
}

export interface Usuario {
  id: number
  nome: string
  email: string
  clienteId: number
  telefone?: string
  servicoContratado?: string
  diaVencimento?: number
  fotoUrl?: string
  role?: 'gestor' | 'cliente'
}

export interface AuthResponse {
  token: string
  usuario: Usuario
}

export interface NotificacaoStatus {
  ativada: boolean
  mensagem: string
}
