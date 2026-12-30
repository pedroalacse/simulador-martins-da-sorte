import React from 'react';
import { LotteryType } from '../types';
import { Extra, MESES, TOTAL_TREVOS, temMes, temTrevos } from '../lib/extras';

// Escolha dos trevos (+Milionária) ou do Mês da Sorte (Dia de Sorte). Nos outros jogos não aparece.
const ExtraPicker: React.FC<{ type: LotteryType; valor: Extra; mudar: (e: Extra) => void }> = ({ type, valor, mudar }) => {
  if (temTrevos(type)) {
    const trevos = valor.trevos ?? [];
    return (
      <div role="group" aria-label="Trevos" className="max-w-md mx-auto w-full">
        <p className="text-sm font-bold text-slate-700">Trevos (2 ou mais)</p>
        <div className="grid grid-cols-6 gap-1 mt-1">
          {Array.from({ length: TOTAL_TREVOS }, (_, i) => i + 1).map((t) => {
            const tem = trevos.includes(t);
            return (
              <button
                key={t}
                type="button"
                aria-pressed={tem}
                aria-label={`Trevo ${t}`}
                onClick={() => mudar({ trevos: tem ? trevos.filter((x) => x !== t) : [...trevos, t].sort((a, b) => a - b) })}
                className={`h-11 rounded-lg border text-sm font-black ${tem ? 'bg-indigo-800 border-transparent text-white' : 'bg-white border-slate-300 text-slate-600'}`}
              >
                🍀 {t}
              </button>
            );
          })}
        </div>
        <p className="mt-1 text-xs text-slate-600">{trevos.length < 2 ? 'O que você não escolher, o simulador sorteia.' : trevos.length > 2 ? 'Mais de 2 trevos aumenta o preço.' : 'Com 2 trevos, o preço é o normal.'}</p>
      </div>
    );
  }
  if (temMes(type)) {
    return (
      <label className="block max-w-md mx-auto w-full text-sm font-bold text-slate-700">Mês da Sorte
        <select value={valor.mes ?? 0} onChange={(e) => mudar({ mes: Number(e.target.value) || undefined })} className="mt-1 block w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-bold text-slate-800">
          <option value={0}>O simulador sorteia</option>
          {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
      </label>
    );
  }
  return null;
};

export default ExtraPicker;
