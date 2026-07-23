export interface Cobranca {
  id: number
  clienteId?: number
  descricao: string
  valor: number
  vencimento: string
  status: 'PENDENTE' | 'PAGA' | 'ATRASADA' | 'CANCELADA'
  checkoutUrl?: string
  
  // Novos campos adicionados para não quebrar o TypeScript no WhatsApp:
  telefone?: string
  telefone_cliente?: string
  nome?: string
  nome_cliente?: string
  pix_copia_cola?: string
  checkout_url?: string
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
  primeiroAcesso?: boolean
}

export interface AuthResponse {
  token: string
  usuario: Usuario
}

export interface NotificacaoStatus {
  ativada: boolean
  mensagem: string
}
