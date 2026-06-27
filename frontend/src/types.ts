export interface Cobranca {
  id: number;
  clienteId?: number;
  valor: number;
  vencimento: string;
  status: 'PENDENTE' | 'PAGA';
  descricao: string;
  checkoutUrl?: string;
}
