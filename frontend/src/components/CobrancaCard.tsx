import { useState } from 'react';
import { Cobranca } from '../types/cobranca';
import jsPDF from 'jspdf';
import { useToast } from '../contexts/ToastContext'; // 👉 Importado o hook de Toasts

interface CobrancaCardProps {
  cobranca: Cobranca;
  isGestor?: boolean;
  token?: string;
}

export default function CobrancaCard({ cobranca, isGestor = false, token }: CobrancaCardProps) {
  const [enviandoWhatsapp, setEnviandoWhatsapp] = useState(false);
  const { mostrarToast } = useToast(); // 👉 Trocando alert() pelo nosso Toast

  // 👉 Adicionado cores com opacidade menor para o modo dark, para não "gritar" na tela escura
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

  const handleReforcarWhatsApp = async () => {
    if (!token) return;
    setEnviandoWhatsapp(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/whatsapp/reforcar/${cobranca.id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.erro || 'Falha ao enviar mensagem');
      }
      mostrarToast('Mensagem enviada com sucesso pelo WhatsApp!', 'sucesso');
    } catch (err) {
      console.error('[WhatsApp] Erro ao reforçar cobrança:', err);
      mostrarToast('Não foi possível enviar a mensagem. Tente novamente.', 'erro');
    } finally {
      setEnviandoWhatsapp(false);
    }
  };

  return (
    <div className={`rounded-xl p-6 border-2 ${config.bg} ${config.border} transition-all duration-300 hover:shadow-md flex flex-col h-full`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className={`font-bold text-lg mb-1 ${config.text} transition-colors`}>{cobranca.descricao}</h3>
          <p className={`text-sm ${config.text} opacity-80 transition-colors`}>
            Vence em: {new Date(cobranca.vencimento).toLocaleDateString('pt-BR')}
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${config.badge} transition-colors`}>
          {config.label}
        </span>
      </div>

      <div className="mt-2 mb-6 flex-grow">
        <p className={`text-3xl font-black ${config.text} transition-colors`}>
          R$ {Number(cobranca.valor).toFixed(2).replace('.', ',')}
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-2">
        {cobranca.status === 'PENDENTE' && cobranca.checkoutUrl && (
          <button
            onClick={() => window.open(cobranca.checkoutUrl, '_blank')}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            💳 Pagar Agora
          </button>
        )}

        {cobranca.status === 'PAGA' && (
          <button
            onClick={gerarReciboPDF}
            className="w-full bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-600 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            📄 Baixar Recibo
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
  );
}
