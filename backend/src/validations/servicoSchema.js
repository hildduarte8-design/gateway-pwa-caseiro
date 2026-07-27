// backend/src/validations/servicoSchema.js
import { z } from 'zod';

export const servicoSchema = z.object({
  nome: z.string({
    required_error: 'O nome do serviço é obrigatório.',
  }).min(1, 'O nome do serviço não pode estar vazio.'),
  
  preco: z.preprocess(
    (val) => {
      if (val === '' || val === null || val === undefined) return undefined;
      if (typeof val === 'number') return val;
      const limpo = String(val).replace(/\./g, '').replace(',', '.');
      return Number(limpo);
    },
    z.number({
      required_error: 'O preço é obrigatório.',
      invalid_type_error: 'O preço deve ser um número válido.',
    }).min(15, 'O preço mínimo para serviços recorrentes no Asaas é R$ 15,00.')
  ),
  
  descricao: z.string().optional().nullable(),
  ativo: z.boolean().optional(),
});
