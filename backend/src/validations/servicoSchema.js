// backend/src/validations/servicoSchema.js
import { z } from 'zod';

export const servicoSchema = z.object({
  nome: z.string({
    required_error: 'O nome do serviço é obrigatório.',
  }).min(1, 'O nome do serviço não pode estar vazio.'),
  
  preco: z.number({
    required_error: 'O preço é obrigatório.',
    invalid_type_error: 'O preço deve ser um número válido.',
  }).positive('O preço deve ser maior que zero.'),
  
  descricao: z.string().optional().nullable(),
  ativo: z.boolean().optional(),
});
