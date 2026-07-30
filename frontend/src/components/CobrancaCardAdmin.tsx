import { useState } from 'react';
import { Cobranca, Usuario, AuthResponse, NotificacaoStatus } from '../types/cobranca'; // Ajuste aqui se necessário
import CobrancaCard from './CobrancaCard';
import { useToast } from '../contexts/ToastContext';
import Swal from 'sweetalert2';

interface CobrancaCardAdminProps {
  cobranca: Cobranca;
  token?: string;
  onAtualizar?: () => void; // Nova função para atualizar a lista após a baixa
}

export default function CobrancaCardAdmin({ cobranca, token, onAtualizar }: CobrancaCardAdminProps) {
  const [enviandoWhatsapp, setEnviandoWhatsapp] = useState(false);
  const [processandoBaixa, setProcessandoBaixa] = useState(false);
  const { mostrarToast } = useToast();

  // Função antiga (mantida caso você volte a usar o disparo automático pago no futuro)
  const handleReforcarWhatsApp = async () => {
    if (!token) return;
    setEnviandoWhatsapp(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/whatsapp/reforcar/${cobranca.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.erro || 'Falha ao enviar mensagem');
      mostrarToast('Mensagem enviada com sucesso pelo WhatsApp!', 'sucesso');
    } catch (err) {
      console.error('[WhatsApp] Erro ao reforçar cobrança:', err);
      mostrarToast('Não foi possível enviar a mensagem. Tente novamente.', 'erro');
    } finally {
      setEnviandoWhatsapp(false);
    }
  };

  // Nova função 100% gratuita que abre o WhatsApp Web
  const dispararCobrancaWhatsApp = () => {
    const telefone = cobranca.telefone || cobranca.telefone_cliente || '';
    const nome = cobranca.nome || cobranca.nome_cliente || 'Cliente';

    const numeroLimpo = telefone.replace(/\D/g, '');
    const telefoneWhatsApp = numeroLimpo.startsWith('55') ? numeroLimpo : `55${numeroLimpo}`;

    if (!telefoneWhatsApp) {
      mostrarToast('O telefone do cliente não está cadastrado.', 'erro');
      return;
    }

    const texto = `Olá, ${nome}! Tudo bem?\n\n` +
      `Notamos que a mensalidade da sua Central de Rastreamento está pendente.\n\n` +
      `Para manter o sinal do seu veículo ativo e evitar o bloqueio no sistema, você pode efetuar o pagamento rapidamente via Pix Copia e Cola. Basta copiar o código abaixo e colar no app do seu banco:\n\n` +
      `\`${cobranca.pix_copia_cola || 'Chave Pix não disponível'}\`\n\n` +
      `📄 Se preferir pagar por boleto ou cartão de crédito, acesse o portal seguro:\n${cobranca.checkout_url || ''}\n\n` +
      `Se você já efetuou o pagamento nas últimas horas, por favor, desconsidere esta mensagem. Qualquer dúvida, estamos à disposição!`;

    const url = `https://wa.me/${telefoneWhatsApp}?text=${encodeURIComponent(texto)}`;
    window.open(url, '_blank');
  };

  // ==========================================
  // NOVA FUNÇÃO: BAIXA MANUAL (IRREVERSÍVEL)
  // ==========================================
  const handleBaixaManual = async () => {
    const result = await Swal.fire({
      title: '⚠️ Ação Irreversível!',
      html: `
        Você está prestes a dar baixa manual nesta cobrança (ID #${cobranca.id}).<br/><br/>
        <b>O valor de R$ ${Number(cobranca.valor).toFixed(2).replace('.', ',')} NÃO entrará no seu saldo do Asaas.</b><br/>
        O sistema entende que você já recebeu esse valor em mãos (Dinheiro/PIX direto).
      `,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#d33',
      cancelButtonColor: '#64748b',
      confirmButtonText: 'Sim, dar baixa manual',
      cancelButtonText: 'Cancelar'
    });

    if (result.isConfirmed) {
      setProcessandoBaixa(true);
      const hoje = new Date().toISOString().split('T')[0];

      try {
        const res = await fetch(`${import.meta.env.VITE_API_URL}/api/cobrancas/baixa-manual`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            paymentId: cobranca.asaas_payment_id || cobranca.id, // Envia o ID pro backend processar
            valor: cobranca.valor,
            dataPagamento: hoje
          })
        });

        const data = await res.json();

        if (res.ok && data.success) {
          Swal.fire('Sucesso!', 'Cobrança liquidada manualmente.', 'success');
          if (onAtualizar) onAtualizar(); // Recarrega a tela para a cobrança ficar verde (PAGA)
        } else {
          Swal.fire('Erro!', data.message || 'Você não tem permissão para isso.', 'error');
        }
      } catch (error) {
        Swal.fire('Erro!', 'Falha ao se comunicar com o servidor.', 'error');
      } finally {
        setProcessandoBaixa(false);
      }
    }
  };

  return (
    <div className="relative flex flex-col gap-2">
      {/* ============ CARD PRINCIPAL ============ */}
      <CobrancaCard cobranca={cobranca} token={token} />

      {/* ============ BOTÃO NOVO DO WHATSAPP (Gratuito) ============ */}
      {cobranca.status !== 'PAGA' && (
        <button
          onClick={dispararCobrancaWhatsApp}
          className="w-full bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-4 rounded shadow flex items-center justify-center gap-2 transition-colors"
        >
          <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
          Cobrar via WhatsApp
        </button>
      )}

      {/* ============ TOOLBAR ADMINISTRATIVO ============ */}
      {(cobranca.status === 'PENDENTE' || cobranca.status === 'ATRASADA') && (
        <div className="absolute -top-3 -right-3 z-30 flex gap-2">
          
          {/* NOVO: Botão de Baixa Manual Vermelho */}
          <button
            onClick={handleBaixaManual}
            disabled={processandoBaixa}
            title="Dar Baixa Manual (Irreversível)"
            className="p-2.5 rounded-full bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white shadow-lg transition-all hover:scale-110 active:scale-95 flex items-center justify-center"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </button>

          {/* Botão Antigo de Reforçar API */}
          <button
            onClick={handleReforcarWhatsApp}
            disabled={enviandoWhatsapp}
            title={enviandoWhatsapp ? 'Enviando API...' : 'Reforçar via API WhatsApp'}
            className="p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white shadow-lg transition-all hover:scale-110 active:scale-95"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.67-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.076 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421-7.403h-.004a9.87 9.87 0 00-5.031 1.378c-3.055 2.2-3.997 6.86-2.064 10.589 1.582 3.118 4.744 5.135 8.093 5.135.906 0 1.823-.118 2.716-.354l.042-.013 3.385.202.202-3.385-.013-.042c.236-.893.354-1.81.354-2.716 0-3.349-2.017-6.511-5.135-8.093a9.871 9.871 0 00-1.378-.503zM2.023 23.25h.008c1.08 0 2.122-.26 3.07-.748l.05-.03 3.181.189-.189-3.181-.03-.05c.488-.948.748-1.99.748-3.07 0-5.432 4.424-9.856 9.856-9.856 2.662 0 5.16 1.062 7.04 2.942 1.88 1.88 2.942 4.378 2.942 7.04 0 5.432-4.424 9.856-9.856 9.856-1.08 0-2.122-.26-3.07-.748l-.05-.03-3.181.189-.189-3.181.03-.05c.488-.948.748-1.99.748-3.07 0-5.432-4.424-9.856-9.856-9.856-2.662 0-5.16 1.062-7.04 2.942C1.062 5.84 0 8.338 0 11z" />
            </svg>
          </button>

        </div>
      )}
    </div>
  );
}

// Suas interfaces continuam aqui embaixo...
export interface Cobranca {
// ...
