export interface Cobranca {
  id: number
  clienteId?: number
  descricao: string
  valor: number
  vencimento: string
  status: 'PENDENTE' | 'PAGA' | 'ATRASADA' | 'CANCELADA'
  checkoutUrl?: string
  criadoEm?: string

  // 🔧 Dados do cliente vindos via JOIN em cobrancasRoutes.js (GET /:customerId)
  // Tudo em camelCase agora — sem mais duplicação snake_case/camelCase
  // nem necessidade de cast `any` nos componentes que consomem isso.
  nomeCliente?: string
  telefone?: string
  pixCopiaCola?: string
  asaasPaymentId?: string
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
