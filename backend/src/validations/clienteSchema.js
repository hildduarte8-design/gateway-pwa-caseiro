import { z } from 'zod';

export const criarClienteSchema = z.object({
  nome: z.string({ required_error: "O nome é obrigatório." })
         .min(3, "O nome deve ter pelo menos 3 caracteres.")
         .max(100, "O nome é muito longo."),
  email: z.string({ required_error: "O e-mail é obrigatório." })
          .email("Formato de e-mail inválido.")
          .max(150, "O e-mail é muito longo."),
  senha: z.string({ required_error: "A senha é obrigatória." })
          .min(6, "A senha deve ter no mínimo 6 caracteres.")
          .max(50, "A senha é muito longa."),
  telefone: z.string().max(20, "Telefone muito longo.").optional(),
  servicoContratado: z.string().max(100).optional(),
  diaVencimento: z.number().int().min(1).max(31).optional()
}).strict();
