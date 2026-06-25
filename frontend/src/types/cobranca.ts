export interface Cobranca {
  id: number
  clienteId?: number
  descricao: string
  valor: number
  vencimento: string
  status: 'PENDENTE' | 'PAGA'
  checkoutUrl?: string
}

export interface Usuario {
  id: number
  nome: string
  email: string
  role?: string
}
