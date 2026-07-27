// backend/src/validations/clienteSchema.js
import { z } from 'zod';

export const criarClienteSchema = z.object({
  nome: z.string({ required_error: "O nome é obrigatório." })
         .min(3, "O nome deve ter pelo menos 3 caracteres.")
         .max(100, "O nome é muito longo."),
  email: z.string({ required_error: "O e-mail é obrigatório." })
          .email("Formato de e-mail inválido.")
          .max(150, "O e-mail é muito longo."),
  telefone: z.string().max(20, "Telefone muito longo.").optional(),
  servicoContratado: z.string().max(100).optional(),
  diaVencimento: z.coerce.number().int().min(1).max(28, "Use um dia entre 1 e 28 (evita problema em meses curtos).").optional(),
  
  cpfCnpj: z.string()
            .transform((v) => v.replace(/\D/g, ''))
            .refine((v) => v.length === 11 || v.length === 14, "CPF deve ter 11 dígitos ou CNPJ 14 dígitos.")
            .optional(),
            
  valorMensalidade: z.coerce.number().positive("O valor deve ser maior que zero.").max(100000).optional(),

  // 👇 NOVOS CAMPOS: autorizados pelo Zod para o vínculo com serviços
  servico_id: z.coerce.number().optional().nullable(),
  servicoId: z.union([z.string(), z.number()]).optional().nullable(),
}).strict();
