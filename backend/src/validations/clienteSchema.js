// backend/src/validations/clienteSchema.js
import { z } from 'zod';

export const criarClienteSchema = z.object({
  nome: z.string({ required_error: "O nome é obrigatório." })
         .min(3, "O nome deve ter pelo menos 3 caracteres.")
         .max(100, "O nome é muito longo."),
         
  email: z.string({ required_error: "O e-mail é obrigatório." })
          .email("Formato de e-mail inválido.")
          .max(150, "O e-mail é muito longo."),
          
  telefone: z.string().max(20, "Telefone muito longo.").optional().nullable(),
  servicoContratado: z.string().max(100).optional().nullable(),
  
  diaVencimento: z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? undefined : Number(v)),
    z.number().int().min(1).max(28, "Use um dia entre 1 e 28.").optional().nullable()
  ),
  
  cpfCnpj: z.string()
            .transform((v) => (v ? v.replace(/\D/g, '') : ''))
            .refine((v) => v.length === 0 || v.length === 11 || v.length === 14, "CPF deve ter 11 dígitos ou CNPJ 14 dígitos.")
            .optional()
            .nullable(),
            
  valorMensalidade: z.preprocess(
    (val) => {
      if (val === '' || val === null || val === undefined) return undefined;
      if (typeof val === 'number') return val;
      // Substitui pontos de milhar e troca vírgula por ponto para o JS entender
      const limpo = String(val).replace(/\./g, '').replace(',', '.');
      return Number(limpo);
    },
    z.number().positive("O valor deve ser maior que zero.").max(100000).optional().nullable()
  ),

  servico_id: z.coerce.number().optional().nullable(),
  servicoId: z.union([z.string(), z.number()]).optional().nullable(),
}).strict();
