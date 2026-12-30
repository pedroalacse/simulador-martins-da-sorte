import React from 'react';
import { LotteryType } from '../types';
import { LOTTERY_CONFIGS } from '../constants';
import { MESES, TOTAL_TREVOS } from '../lib/extras';

interface CartelaProps {
  type: LotteryType;
  marcadas: number[];
  titulo?: string;
  /** dezenas que a própria pessoa escolheu: ficam com um contorno */
  fixas?: number[];
  /** dezenas sorteadas (conferência) */
  acertos?: number[];
  /** se existir, dá para tocar nas dezenas */
  onToggle?: (n: number) => void;
  cheia?: boolean;
  trevos?: number[];
  mes?: number;
  /** quantas vezes cada dezena saiu: aparece pequeno embaixo do número */
  contagem?: number[];
  /** quais dezenas desenhar e em que ordem; sem isso, todas em ordem de número */
  dezenas?: number[];
}

const dois = (n: number) => String(n).padStart(2, '0');

// Desenho do volante: todas as dezenas da loteria, com as do jogo pintadas.
const Cartela: React.FC<CartelaProps> = ({ type, marcadas, titulo, fixas = [], acertos = [], onToggle, cheia, trevos, mes, contagem, dezenas }) => {
  const cfg = LOTTERY_CONFIGS[type];
  const pintada = `${cfg.color} border-transparent ${type === 'TIMEMANIA' ? 'text-slate-900' : 'text-white'}`;
  const colunas = cfg.rangeMax === 25 ? 'grid-cols-5' : 'grid-cols-10';
  return (
    <div className="w-full max-w-md mx-auto bg-white border border-slate-300 rounded-xl overflow-hidden">
      <div className={`${pintada} px-3 py-1.5 flex justify-between items-center gap-2 text-xs font-black`}>
        <span>{cfg.name}</span>
        <span>{titulo ?? `${marcadas.length} dezenas`}</span>
      </div>
      <div className={`grid ${colunas} gap-1 p-2`}>
        {(dezenas ?? Array.from({ length: cfg.rangeMax }, (_, i) => i + 1)).map((n) => {
          const marcada = marcadas.includes(n);
          const cor = acertos.includes(n) && marcada
            ? 'bg-amber-300 border-amber-500 text-slate-900'
            : marcada ? pintada : 'bg-white border-slate-200 text-slate-500';
          const classe = `${contagem ? 'h-11 flex-col leading-tight' : onToggle ? 'h-9' : 'h-7'} flex items-center justify-center rounded border text-xs font-bold ${cor} ${marcada && fixas.includes(n) ? 'ring-2 ring-slate-800' : ''}`;
          const conteudo = contagem ? <>{dois(n)}<span className={`font-medium ${contagem[n - 1] < 100 ? 'text-[11px]' : 'text-[9px] min-[350px]:text-[11px] tracking-tighter'}`}>{contagem[n - 1]}{contagem[n - 1] < 100 && 'x'}</span></> : dois(n);
          return onToggle ? (
            <button key={n} type="button" aria-pressed={marcada} disabled={!marcada && cheia} onClick={() => onToggle(n)} className={`${classe} disabled:opacity-40`}>{conteudo}</button>
          ) : (
            <span key={n} className={classe}>{conteudo}</span>
          );
        })}
      </div>
      {trevos && (
        <div className="flex flex-wrap items-center gap-1 px-2 pb-2 text-xs font-bold text-slate-700">
          <span className="mr-1">Trevos</span>
          {Array.from({ length: TOTAL_TREVOS }, (_, i) => i + 1).map((t) => (
            <span key={t} className={`w-8 h-7 flex items-center justify-center rounded border ${trevos.includes(t) ? pintada : 'bg-white border-slate-200 text-slate-500'}`}>{t}</span>
          ))}
        </div>
      )}
      {mes && <p className="px-2 pb-2 text-xs font-bold text-slate-700">Mês da Sorte: <span className={`${pintada} rounded px-2 py-1`}>{MESES[mes - 1]}</span></p>}
    </div>
  );
};

export default Cartela;
