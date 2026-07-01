import { Cobranca } from '../types/cobranca';
import jsPDF from 'jspdf';

interface CobrancaCardProps {
  cobranca: Cobranca;
  backendUrl: string;
}

export default function CobrancaCard({ cobranca, backendUrl }: CobrancaCardProps) {
  const statusConfig = {
    PENDING: { bg: 'bg-yellow-50', border: 'border-yellow-200', text: 'text-yellow-800', badge: 'bg-yellow-200 text-yellow-800', label: 'Pendente' },
    PAID: { bg: 'bg-green-50', border: 'border-green-200', text: 'text-green-800', badge: 'bg-green-200 text-green-800', label: 'Paga' },
    OVERDUE: { bg: 'bg-red-50', border: 'border-red-200', text: 'text-red-800', badge: 'bg-red-200 text-red-800', label: 'Atrasada' },
    CANCELLED: { bg: 'bg-gray-50', border: 'border-gray-200', text: 'text-gray-800', badge: 'bg-gray-200 text-gray-800', label: 'Cancelada' },
  };

  const config = statusConfig[cobranca.status] || statusConfig.PENDING;

  // Função para gerar o recibo em PDF
  const gerarReciboPDF = () => {
    const doc = new jsPDF();
    
    // Cabeçalho da Empresa
    doc.setFontSize(22);
    doc.setTextColor(79, 70, 229); // Cor Indigo
    doc.text('Gateway Imperial', 20, 30);
    
    doc.setFontSize(12);
    doc.setTextColor(100, 100, 100);
    doc.text('Recibo de Pagamento de Serviços', 20, 40);
    doc.line(20, 45, 190, 45); // Linha divisória

    // Dados do Recibo
    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(`Fatura Nº: #${cobranca.id}`, 20, 60);
    doc.text(`Descrição: ${cobranca.descricao}`, 20, 70);
    doc.text(`Data de Vencimento: ${new Date(cobranca.vencimento).toLocaleDateString('pt-BR')}`, 20, 80);
    
    // Valor (Em destaque)
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`Valor Pago: R$ ${Number(cobranca.valor).toFixed(2).replace('.', ',')}`, 20, 100);
    
    // Rodapé de autenticação
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(150, 150, 150);
    doc.text(`Documento gerado eletronicamente em ${new Date().toLocaleString('pt-BR')}`, 20, 130);
    doc.text('Obrigado pela confiança!', 20, 138);

    // Salva o arquivo no computador/celular do cliente
    doc.save(`Recibo_Fatura_${cobranca.id}.pdf`);
  };

  return (
    <div className={`rounded-xl p-6 border-2 ${config.bg} ${config.border} transition-all hover:shadow-md flex flex-col h-full`}>
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className={`font-bold text-lg mb-1 ${config.text}`}>{cobranca.descricao}</h3>
          <p className={`text-sm ${config.text} opacity-80`}>
            Vence em: {new Date(cobranca.vencimento).toLocaleDateString('pt-BR')}
          </p>
        </div>
        <span className={`px-3 py-1 rounded-full text-xs font-bold ${config.badge}`}>
          {config.label}
        </span>
      </div>

      <div className="mt-2 mb-6 flex-grow">
        <p className={`text-3xl font-black ${config.text}`}>
          R$ {Number(cobranca.valor).toFixed(2).replace('.', ',')}
        </p>
      </div>

      {/* Botões Dinâmicos dependendo do Status */}
      <div className="mt-auto flex gap-2">
        {cobranca.status === 'PENDING' && (
          <button
            onClick={() => window.open(cobranca.checkout_url, '_blank')}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
          >
            💳 Pagar Agora
          </button>
        )}

        {cobranca.status === 'PAID' && (
          <button
            onClick={gerarReciboPDF}
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2 shadow-sm"
          >
            📄 Baixar Recibo
          </button>
        )}
      </div>
    </div>
  );
}
