import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { X, Heart, Copy, Check } from 'lucide-react';
import { SUPPORT } from '../constants';
import { pixCopiaECola } from '../lib/pix';

interface SupportModalProps {
  onClose: () => void;
  motivo?: string; // ex.: texto de parabéns quando o conferidor acha um prêmio
}

const SupportModal: React.FC<SupportModalProps> = ({ onClose, motivo }) => {
  const codigo = pixCopiaECola(SUPPORT.pixKey, SUPPORT.name, SUPPORT.city);
  const [qr, setQr] = useState('');
  const [copiado, setCopiado] = useState<'codigo' | 'chave' | ''>('');

  useEffect(() => {
    QRCode.toDataURL(codigo, { width: 260, margin: 1 }).then(setQr).catch(() => setQr(''));
  }, [codigo]);

  const copiar = async (texto: string, qual: 'codigo' | 'chave') => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(qual);
      setTimeout(() => setCopiado(''), 2500);
    } catch {
      window.prompt('Copie o texto abaixo:', texto);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden max-h-[95vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="relative bg-emerald-700 p-7 text-white text-center">
          <button onClick={onClose} aria-label="Fechar" className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={22} />
          </button>
          <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-lg">
            <Heart className="text-emerald-700 w-7 h-7" />
          </div>
          <h2 className="text-2xl font-black">Apoie o Marjosompe da Sorte 🍀</h2>
          {motivo && <p className="text-emerald-50 text-sm mt-2 font-semibold">{motivo}</p>}
        </div>

        <div className="p-7 space-y-5 text-center">
          <p className="text-sm text-slate-600 leading-relaxed">
            Este simulador é <strong>gratuito</strong>. Se ele te ajudou de alguma forma, qualquer valor ajuda a manter o site no ar e a melhorar as ferramentas.
            A doação é <strong>totalmente voluntária</strong> e não muda nada no uso do simulador.
          </p>

          {qr ? (
            <img src={qr} alt="QR Code Pix para doação" className="mx-auto w-56 h-56 rounded-xl border border-slate-200" />
          ) : (
            <div className="mx-auto w-56 h-56 rounded-xl bg-slate-100 animate-pulse" />
          )}
          <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Abra o app do seu banco e escaneie</p>

          <button
            onClick={() => copiar(codigo, 'codigo')}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white py-3.5 rounded-xl font-black hover:bg-emerald-700 transition-all"
          >
            {copiado === 'codigo' ? <><Check size={18} /> CÓDIGO COPIADO</> : <><Copy size={18} /> COPIAR PIX COPIA E COLA</>}
          </button>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-left">
            <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest block">Chave Pix</span>
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold text-slate-700 text-sm break-all">{SUPPORT.pixKey}</span>
              <button onClick={() => copiar(SUPPORT.pixKey, 'chave')} className="text-emerald-700 text-xs font-black whitespace-nowrap">
                {copiado === 'chave' ? 'COPIADA' : 'COPIAR'}
              </button>
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">Recebedor: {SUPPORT.name}</span>
          </div>

          <p className="text-[11px] text-slate-400 leading-relaxed">
            Confira o nome do recebedor no app do banco antes de confirmar. Nunca pedimos senha, dados de cartão ou qualquer pagamento para liberar prêmios.
          </p>
        </div>
      </div>
    </div>
  );
};

export default SupportModal;
