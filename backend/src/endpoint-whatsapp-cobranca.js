/**
 * ============================================
 * ENDPOINT: Dados para Disparar WhatsApp
 * GET /api/admin/cobranca/:id/whatsapp
 * ============================================
 * Retorna tudo que é preciso pra montar o link wa.me
 */

import { obterDadosCobrancaParaWhatsApp } from '../services/cobrancaService.js';

/**
 * GET /api/admin/cobranca/:cobrancaId/whatsapp
 * Headers: Authorization: Bearer <token_gestor>
 */
export async function obterDadosWhatsAppCobranca(req, res) {
  try {
    // Validar acesso (gestor)
    const usuario = req.user;
    if (usuario.role !== 'gestor') {
      return res.status(403).json({ message: 'Apenas gestores podem acessar' });
    }

    const { cobrancaId } = req.params;

    if (!cobrancaId) {
      return res.status(400).json({ message: 'cobrancaId é obrigatório' });
    }

    // Obter dados formatados
    const dados = await obterDadosCobrancaParaWhatsApp(parseInt(cobrancaId));

    // Montar link wa.me
    const telefone = dados.cliente.telefone.replace(/[\s\(\)\-]/g, '');
    const numeroCom55 = telefone.startsWith('55') ? telefone : '55' + telefone;
    const mensagemCodificada = encodeURIComponent(dados.mensagem);
    const linkWhatsApp = `https://wa.me/${numeroCom55}?text=${mensagemCodificada}`;

    return res.status(200).json({
      success: true,
      data: {
        cliente: dados.cliente,
        cobranca: dados.cobranca,
        mensagem: dados.mensagem,
        linkWhatsApp: linkWhatsApp,
        pix: dados.pix,
        boleto: dados.boleto,
      },
    });

  } catch (err) {
    console.error('[obterDadosWhatsAppCobranca] Erro:', err);
    return res.status(500).json({
      success: false,
      message: `Erro: ${err.message}`,
    });
  }
}

/**
 * ============================================
 * COMO USAR NO FRONTEND
 * ============================================

// No AdminPage, quando clica no botão "Cobrar via WhatsApp":

const handleCobrarWhatsApp = async (cobrancaId) => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/admin/cobranca/${cobrancaId}/whatsapp`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );

    const resultado = await response.json();
    
    if (resultado.success) {
      // Abre WhatsApp com link
      window.open(resultado.data.linkWhatsApp, '_blank');
      mostrarToast('WhatsApp aberto! Revise a mensagem antes de enviar.', 'sucesso');
    }
  } catch (err) {
    mostrarToast('Erro ao preparar WhatsApp', 'erro');
  }
};

 * ============================================
 * RESPOSTA ESPERADA
 * ============================================

{
  "success": true,
  "data": {
    "cliente": {
      "id": 1,
      "nome": "João Silva",
      "telefone": "11999999999"
    },
    "cobranca": {
      "id": 5,
      "valor": 50,
      "descricao": "Rastreamento Veicular",
      "vencimento": "2026-07-15",
      "status": "ATRASADA"
    },
    "mensagem": "Olá João Silva! 👋\n\nNotamos que a sua mensalidade está em atraso...",
    "linkWhatsApp": "https://wa.me/5511999999999?text=Ol%C3%A1...",
    "pix": "00020101021126...",
    "boleto": "https://sandbox.asaas.com/i/PAY_ABC123"
  }
}

 * ============================================
 */