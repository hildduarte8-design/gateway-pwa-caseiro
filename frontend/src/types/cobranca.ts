export type StatusCobranca = 'PENDING' | 'PAID';

export interface Cobranca {
  id: string;
  clienteId: string;
  descricao: string;
  valor: number;
  vencimento: string;
  status: StatusCobranca;
  checkoutUrl?: string | null;
}
