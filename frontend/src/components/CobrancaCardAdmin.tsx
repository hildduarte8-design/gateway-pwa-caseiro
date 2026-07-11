import { useState } from 'react';
import { Cobranca } from '../types/cobranca';
import CobrancaCard from './CobrancaCard';
import { useToast } from '../contexts/ToastContext';

interface CobrancaCardAdminProps {
  cobranca: Cobranca;
  token?: string;
}

export default function CobrancaCardAdmin({ cobranca, token }: CobrancaCardAdminProps) {
  const [enviandoWhatsapp, setEnviandoWhatsapp] = useState(false);
  const { mostrarToast } = useToast();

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

  return (
    <div className="relative">
      {/* ============ CARD PRINCIPAL (sem ações de gestor) ============ */}
      <CobrancaCard cobranca={cobranca} token={token} />

      {/* ============ TOOLBAR ADMINISTRATIVO (overlay discreto) ============ */}
      {(cobranca.status === 'PENDENTE' || cobranca.status === 'ATRASADA') && (
        <div className="absolute -top-2 -right-2 z-30 flex gap-1">
          <button
            onClick={handleReforcarWhatsApp}
            disabled={enviandoWhatsapp}
            title={enviandoWhatsapp ? 'Enviando...' : 'Reforçar via WhatsApp'}
            className="p-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white shadow-lg transition-all hover:scale-110 active:scale-95"
          >
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.67-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.076 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421-7.403h-.004a9.87 9.87 0 00-5.031 1.378c-3.055 2.2-3.997 6.86-2.064 10.589 1.582 3.118 4.744 5.135 8.093 5.135.906 0 1.823-.118 2.716-.354l.042-.013 3.385.202.202-3.385-.013-.042c.236-.893.354-1.81.354-2.716 0-3.349-2.017-6.511-5.135-8.093a9.871 9.871 0 00-1.378-.503zM2.023 23.25h.008c1.08 0 2.122-.26 3.07-.748l.05-.03 3.181.189.189-3.181-.03-.05c.488-.948.748-1.99.748-3.07 0-5.432 4.424-9.856 9.856-9.856 2.662 0 5.16 1.062 7.04 2.942 1.88 1.88 2.942 4.378 2.942 7.04 0 5.432-4.424 9.856-9.856 9.856-1.08 0-2.122-.26-3.07-.748l-.05-.03-3.181.189-.189-3.181.03-.05c.488-.948.748-1.99.748-3.07 0-5.432-4.424-9.856-9.856-9.856-2.662 0-5.16 1.062-7.04 2.942C1.062 5.84 0 8.338 0 11z" />
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
