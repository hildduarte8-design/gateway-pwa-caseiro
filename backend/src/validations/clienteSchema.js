// Substitui: backend/src/validations/clienteSchema.js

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
  diaVencimento: z.coerce.number().int().min(1).max(28, "Use um dia entre 1 e 28 (evita problema em meses curtos).").optional(),

  // 👇 NOVOS CAMPOS — necessários para gerar a assinatura recorrente no Asaas
  cpfCnpj: z.string()
            .transform((v) => v.replace(/\D/g, ''))
            .refine((v) => v.length === 11 || v.length === 14, "CPF deve ter 11 dígitos ou CNPJ 14 dígitos.")
            .optional(),
  valorMensalidade: z.coerce.number().positive("O valor deve ser maior que zero.").max(100000).optional(),
}).strict();