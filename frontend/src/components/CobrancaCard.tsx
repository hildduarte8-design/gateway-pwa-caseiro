import { useState, useEffect } from 'react';
import { Cobranca } from '../types/cobranca';
import jsPDF from 'jspdf';
import { useToast } from '../contexts/ToastContext';

interface CobrancaCardProps {
  cobranca: Cobranca;
  isGestor?: boolean;
  token?: string;
}

export default function CobrancaCard({ cobranca, isGestor = false, token }: CobrancaCardProps) {
  const [enviandoWhatsapp, setEnviandoWhatsapp] = useState(false);
  const [gerandoLink, setGerandoLink] = useState(false); // 👉 Novo estado para o gerador
  const { mostrarToast } = useToast();
  const [animarCheck, setAnimarCheck] = useState(false);
  
  // Controle do Modal do Recibo
  const [modalReciboAberto, setModalReciboAberto] = useState(false);

  useEffect(() => {
    if (cobranca.status === 'PAGA') {
      const timer = setTimeout(() => setAnimarCheck(true), 150);
      return () => clearTimeout(timer);
    }
    return () => {}; 
  }, [cobranca.status]);

  const statusConfig = {
    PENDENTE: { 
      bg: 'bg-yellow-50 dark:bg-yellow-900/20', 
      border: 'border-yellow-200 dark:border-yellow-900/50', 
      text: 'text-yellow-800 dark:text-yellow-300', 
      badge: 'bg-yellow-200 dark:bg-yellow-900/40 text-yellow-800 dark:text-yellow-300', 
      label: 'Pendente' 
    },
    PAGA: { 
      bg: 'bg-green-50 dark:bg-green-900/20', 
      border: 'border-green-200 dark:border-green-900/50', 
      text: 'text-green-800 dark:text-green-300', 
      badge: 'bg-green-200 dark:bg-green-900/40 text-green-800 dark:text-green-300', 
      label: 'Paga' 
    },
    ATRASADA: { 
      bg: 'bg-red-50 dark:bg-red-900/20', 
      border: 'border-red-200 dark:border-red-900/50', 
      text: 'text-red-800 dark:text-red-300', 
      badge: 'bg-red-200 dark:bg-red-900/40 text-red-800 dark:text-red-300', 
      label: 'Atrasada' 
    },
    CANCELADA: { 
      bg: 'bg-gray-50 dark:bg-slate-800/50', 
      border: 'border-gray-200 dark:border-slate-700/50', 
      text: 'text-gray-800 dark:text-gray-300', 
      badge: 'bg-gray-200 dark:bg-slate-700 text-gray-800 dark:text-gray-300', 
      label: 'Cancelada' 
    },
  };
  const config = statusConfig[cobranca.status] || statusConfig.PENDENTE;

  const gerarReciboPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(22);
    doc.setTextColor(79, 70, 229);
    doc.text('Gateway Imperial', 20, 30);
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text('Recibo de Pagamento de Serviços', 20, 40);
    doc.line(20, 45, 190, 45);
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(`Fatura Nº: #${cobranca.id}`, 20, 60);
    doc.text(`Descrição: ${cobranca.descricao}`, 20, 70);
    doc.text(`Data de Vencimento: ${new Date(cobranca.vencimento).toLocaleDateString('pt-BR')}`, 20, 80);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`Valor Pago: R$ ${Number(cobranca.valor).toFixed(2).replace('.', ',')}`, 20, 100);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(150, 150, 150);
    doc.text(`Documento gerado eletronicamente em ${new Date().toLocaleString('pt-BR')}`, 20, 130);
    doc.text('Obrigado pela confiança!', 20, 138);
    doc.save(`Recibo_Fatura_${cobranca.id}.pdf`);
  };

  const handleCompartilhar = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Recibo de Pagamento',
          text: `Comprovante de pagamento da fatura #${cobranca.id} - ${cobranca.descricao} no valor de R$ ${Number(cobranca.valor).toFixed(2).replace('.', ',')}.`,
        });
      } catch (err) {
        console.error('Erro ao compartilhar:', err);
      }
    } else {
      mostrarToast('O compartilhamento nativo não é suportado no seu navegador.', 'info');
    }
  };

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

  // 👉 NOVA FUNÇÃO: Chama o backend para gerar o link usando a nossa nova Fábrica
  const handleGerarLinkPagamento = async () => {
    if (!token) return;
    setGerandoLink(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/gerar-pagamento`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({
          customerId: cobranca.clienteId,
          cobrancaId: cobranca.id,
          valor: cobranca.valor,
          descricao: cobranca.descricao
        })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Falha ao gerar link');
      
      mostrarToast('Link gerado com sucesso! Redirecionando...', 'sucesso');
      
      // Abre o checkout em uma nova aba
      window.open(data.checkoutUrl, '_blank');
      
      // Dica: Se quiser que o botão mude automaticamente para "Pagar Agora" na mesma hora,
      // você precisaria atualizar o estado da lista no componente pai, mas só abrir a aba já ajuda muito!
    } catch (err) {
      console.error('[Gerar Link]', err);
      mostrarToast('Erro ao gerar link de pagamento.', 'erro');
    } finally {
      setGerandoLink(false);
    }
  };

  return (
    <>
      <div className={`relative rounded-xl p-6 border-2 ${config.bg} ${config.border} transition-all duration-300 hover:shadow-md flex flex-col h-full overflow-hidden`}>
        
        {cobranca.status === 'ATRASADA' && (
          <div className="absolute inset-0 rounded-xl border-2 border-red-500 dark:border-red-500/60 animate-pulse pointer-events-none z-10" />
        )}

        <div className="flex justify-between items-start mb-4 z-20">
          <div>
            <h3 className={`font-bold text-lg mb-1 ${config.text} transition-colors`}>{cobranca.descricao}</h3>
            <p className={`text-sm ${config.text} opacity-80 transition-colors`}>
              Vence em: {new Date(cobranca.vencimento).toLocaleDateString('pt-BR')}
            </p>
          </div>
          
          <span className={`px-3 py-1 rounded-full text-xs font-bold ${config.badge} transition-colors flex items-center gap-1`}>
            {cobranca.status === 'PAGA' && (
              <svg 
                className={`w-3.5 h-3.5 stroke-[3] transition-all duration-700 ease-out transform ${
                  animarCheck ? 'scale-100 opacity-100 rotate-0' : 'scale-0 opacity-0 -rotate-45'
                }`}
                fill="none" 
                viewBox="0 0 24 24" 
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            )}
            {config.label}
          </span>
        </div>

        <div className="mt-2 mb-6 flex-grow z-20">
          <p className={`text-3xl font-black ${config.text} transition-colors`}>
            R$ {Number(cobranca.valor).toFixed(2).replace('.', ',')}
          </p>
        </div>

        <div className="mt-auto flex flex-col gap-2 z-20">
          
          {/* Se TEM checkoutUrl, exibe "Pagar Agora" */}
          {(cobranca.status === 'PENDENTE' || cobranca.status === 'ATRASADA') && cobranca.checkoutUrl && (
            <button
              onClick={() => window.open(cobranca.checkoutUrl, '_blank')}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              💳 Pagar Agora
            </button>
          )}

          {/* Se NÃO TEM checkoutUrl, exibe o novo botão "Gerar Link de Pagamento" */}
          {(cobranca.status === 'PENDENTE' || cobranca.status === 'ATRASADA') && !cobranca.checkoutUrl && (
            <button
              onClick={handleGerarLinkPagamento}
              disabled={gerandoLink}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              {gerandoLink ? '⏳ Gerando...' : '⚙️ Gerar Link de Pagamento'}
            </button>
          )}

          {cobranca.status === 'PAGA' && (
            <button
              onClick={() => setModalReciboAberto(true)}
              className="w-full bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              📄 Ver Recibo
            </button>
          )}

          {isGestor && (cobranca.status === 'PENDENTE' || cobranca.status === 'ATRASADA') && (
            <button
              onClick={handleReforcarWhatsApp}
              disabled={enviandoWhatsapp}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 dark:disabled:bg-emerald-800 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              {enviandoWhatsapp ? 'Enviando...' : '📲 Reforçar via WhatsApp'}
            </button>
          )}
        </div>
      </div>

      {/* MODAL VISUAL DO RECIBO (MANTIDO INTACTO) */}
      {modalReciboAberto && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
          <div 
            className="bg-gray-100 dark:bg-slate-900 w-full max-w-sm rounded-xl shadow-2xl overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-white dark:bg-slate-800 m-3 p-6 rounded shadow-sm border border-gray-200 dark:border-slate-700 relative">
              
              <div className="absolute -top-1 left-0 right-0 h-2 bg-repeat-x flex justify-around">
                 {[...Array(15)].map((_, i) => <div key={i} className="w-2 h-2 rounded-full bg-gray-100 dark:bg-slate-900 -mt-1" />)}
              </div>

              <div className="text-center mb-6 pt-2">
                <span className="text-3xl mb-2 block">👑</span>
                <h3 className="font-black text-gray-900 dark:text-white uppercase tracking-widest text-sm">Gateway Imperial</h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mt-1">CNPJ: 00.000.000/0001-00</p>
              </div>

              <div className="border-t-2 border-dashed border-gray-300 dark:border-slate-600 my-4" />

              <div className="space-y-3 font-mono text-sm text-gray-700 dark:text-gray-300">
                <div className="flex justify-between">
                  <span>DATA:</span>
                  <span>{new Date().toLocaleDateString('pt-BR')}</span>
                </div>
                <div className="flex justify-between">
                  <span>FATURA:</span>
                  <span>#{cobranca.id}</span>
                </div>
                <div className="flex justify-between">
                  <span>STATUS:</span>
                  <span className="text-green-600 dark:text-green-400 font-bold">PAGO</span>
                </div>
                
                <div className="border-t-2 border-dashed border-gray-300 dark:border-slate-600 my-4" />
                
                <div className="flex flex-col gap-1">
                  <span className="text-gray-500 dark:text-gray-400 text-xs">DESCRIÇÃO</span>
                  <span className="font-bold">{cobranca.descricao}</span>
                </div>
              </div>

              <div className="border-t-2 border-dashed border-gray-300 dark:border-slate-600 my-4" />

              <div className="flex justify-between items-end font-mono">
                <span className="font-bold text-gray-900 dark:text-white">TOTAL PAGO</span>
                <span className="text-2xl font-black text-gray-900 dark:text-white">
                  R$ {Number(cobranca.valor).toFixed(2).replace('.', ',')}
                </span>
              </div>
            </div>

            <div className="px-3 pb-3 flex gap-2">
              <button
                onClick={() => setModalReciboAberto(false)}
                className="flex-1 py-3 px-4 rounded-lg font-bold bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-white hover:bg-gray-300 transition-colors"
              >
                Fechar
              </button>
              <button
                onClick={handleCompartilhar}
                className="py-3 px-4 rounded-lg font-bold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-200 transition-colors"
                title="Compartilhar"
              >
                <span className="text-lg">📤</span>
              </button>
              <button
                onClick={gerarReciboPDF}
                className="flex-1 py-3 px-4 rounded-lg font-bold bg-green-600 hover:bg-green-700 text-white transition-colors flex justify-center gap-2 items-center"
              >
                Baixar PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
