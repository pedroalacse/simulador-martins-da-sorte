import React, { useState } from 'react';
import { Game } from '../types';
import { textoDosJogos } from '../lib/compartilhar';
import { Share2, X, Copy, Check, MessageCircle } from 'lucide-react';

interface ShareButtonProps {
  games: Game[];
  label?: string;
  className?: string;
  compact?: boolean;
  /** mensagem pronta, no lugar da lista de jogos */
  mensagem?: string;
  nota?: string;
}

// No celular abre a janela de compartilhar do próprio aparelho (WhatsApp, Telegram, etc.).
// No computador abre uma caixinha com WhatsApp e "copiar mensagem".
const ShareButton: React.FC<ShareButtonProps> = ({ games, label = 'COMPARTILHAR', className = '', compact = false, mensagem, nota }) => {
  const [aberto, setAberto] = useState(false);
  const [copiado, setCopiado] = useState(false);
  if (games.length === 0) return null;
  const texto = mensagem ?? textoDosJogos(games);

  const compartilhar = async () => {
    const celular = window.matchMedia?.('(pointer: coarse)').matches;
    if (celular && navigator.share) {
      try {
        await navigator.share({ text: texto });
        return;
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return; // a pessoa desistiu
      }
    }
    setAberto(true);
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const t = document.createElement('textarea');
      t.value = texto;
      document.body.appendChild(t);
      t.select();
      document.execCommand('copy');
      t.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  const enc = encodeURIComponent(texto);

  return (
    <>
      <button
        onClick={compartilhar}
        title="Compartilhar"
        className={className || (compact
          ? 'flex items-center justify-center gap-1.5 bg-sky-50 text-sky-700 hover:bg-sky-100 border border-sky-200 px-3 py-2 rounded-xl font-black text-[11px] transition-all'
          : 'flex items-center justify-center gap-2 bg-sky-600 text-white hover:bg-sky-700 px-5 py-2.5 rounded-xl font-black text-xs transition-all shadow-sm')}
      >
        <Share2 size={compact ? 14 : 16} /> {label}
      </button>

      {aberto && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 flex items-center justify-center p-4" onClick={() => setAberto(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-black text-slate-800 flex items-center gap-2"><Share2 size={18} className="text-sky-600" /> Compartilhar {mensagem ? 'resultado' : games.length === 1 ? 'jogo' : 'jogos'}</h3>
              <button onClick={() => setAberto(false)} className="p-1 rounded-lg hover:bg-slate-100"><X size={20} /></button>
            </div>
            <div className="p-5 space-y-4">
              <pre className="whitespace-pre-wrap break-words text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 max-h-56 overflow-y-auto font-sans text-slate-700">{texto}</pre>
              <div className="grid grid-cols-2 gap-2">
                <a href={`https://wa.me/?text=${enc}`} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-black text-xs">
                  <MessageCircle size={16} /> WhatsApp
                </a>
                <button onClick={copiar} className="flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-900 text-white py-3 rounded-xl font-black text-xs">
                  {copiado ? <><Check size={16} /> Copiado!</> : <><Copy size={16} /> Copiar</>}
                </button>
              </div>
              <p className="text-[11px] text-slate-400 text-center">{nota ?? 'Quem abrir o link vê os jogos no site e pode salvar no próprio histórico para conferir os resultados.'}</p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ShareButton;
