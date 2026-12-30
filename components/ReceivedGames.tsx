import React from 'react';
import { Game } from '../types';
import { LOTTERY_CONFIGS } from '../constants';
import { textoExtra } from '../lib/extras';
import { Share2, Save, X } from 'lucide-react';

interface ReceivedGamesProps {
  games: Game[];
  onSave: () => void;
  onClose: () => void;
}

// Aparece quando alguém abre um link de jogos compartilhados.
const ReceivedGames: React.FC<ReceivedGamesProps> = ({ games, onSave, onClose }) => {
  const dois = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return (
    <div className="mb-8 bg-sky-50 border-2 border-sky-200 rounded-3xl p-5 md:p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h3 className="font-black text-sky-900 text-lg flex items-center gap-2">
            <Share2 size={20} /> {games.length === 1 ? 'Jogo compartilhado com você' : `${games.length} jogos compartilhados com você`}
          </h3>
          <p className="text-xs text-sky-800 mt-1">Salve no seu histórico para conferir automaticamente com os resultados oficiais da Caixa.</p>
        </div>
        <button onClick={onClose} title="Fechar" className="p-1 rounded-lg hover:bg-sky-100 text-sky-700"><X size={20} /></button>
      </div>
      <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
        {games.map((g, i) => {
          const cfg = LOTTERY_CONFIGS[g.lotteryType];
          return (
            <div key={i} className="bg-white rounded-2xl border border-sky-100 p-3 flex flex-col sm:flex-row sm:items-center gap-2">
              <div className="flex items-center gap-2 sm:w-52 flex-shrink-0">
                <span className={`w-3 h-3 rounded-full ${cfg.color}`}></span>
                <span className="font-black text-slate-800 text-sm">{cfg.name}</span>
                <span className="text-[10px] text-slate-400 font-bold">{new Date(g.timestamp).toLocaleDateString('pt-BR')}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {g.numbers.map((n) => (
                  <span key={n} className="w-8 h-8 flex items-center justify-center border-2 border-slate-100 rounded-lg font-black text-xs text-slate-700">{dois(n)}</span>
                ))}
              </div>
              {textoExtra(g) && <span className="text-xs font-bold text-slate-600">{textoExtra(g)}</span>}
            </div>
          );
        })}
      </div>
      <button onClick={onSave} className="mt-4 w-full sm:w-auto flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-700 text-white px-6 py-3 rounded-xl font-black text-sm shadow-md transition-all">
        <Save size={18} /> SALVAR NO MEU HISTÓRICO E CONFERIR
      </button>
    </div>
  );
};

export default ReceivedGames;
