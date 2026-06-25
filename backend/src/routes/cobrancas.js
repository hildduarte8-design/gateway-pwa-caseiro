import { Router } from 'express';
import { mpPreference } from '../services/mercadoPago.js';
import { env } from '../config/env.js';

export const cobrancasRouter = Router();

cobrancasRouter.post('/criar-cobranca', async (req, res) => {
  const { nomeCliente, descricao, valor } = req.body;

  try {
    const preference = await mpPreference.create({
      body: {
        items: [
          {
            title: descricao || 'Cobrança Gateway Imperial',
            quantity: 1,
            unit_price: Number(valor),
          },
        ],
        payer: {
          name: nomeCliente || 'Cliente',
        },
        back_urls: {
          success: `${env.frontendUrl}/pagamento/sucesso`,
          failure: `${env.frontendUrl}/pagamento/falha`,
          pending: `${env.frontendUrl}/pagamento/pendente`,
        },
        auto_return: 'approved',
      },
    });

    res.json({ checkoutUrl: preference.init_point });
  } catch (error) {
    console.error('Erro ao criar preferência MP:', error);
    res.status(500).json({ error: 'Erro ao gerar link de pagamento' });
  }
});
