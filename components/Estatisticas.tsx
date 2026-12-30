import React, { useState } from 'react';
import { LOTTERY_CONFIGS } from '../constants';
import { TipoComBase } from '../lib/estatisticasLoterias';
import { Game } from '../types';
import Statistics from './Statistics';
import EstatisticasLoteria from './EstatisticasLoteria';

const JOGOS: ('MEGA_SENA' | TipoComBase)[] = ['MEGA_SENA', 'DUPLA_SENA', 'MAIS_MILIONARIA', 'DIA_DE_SORTE'];

// Escolha da loteria nas Estatísticas
const Estatisticas: React.FC<{ onSave: (jogos: Game[]) => void }> = ({ onSave }) => {
  const [tipo, setTipo] = useState<(typeof JOGOS)[number]>('MEGA_SENA');
  return (
    <>
      <div role="group" aria-label="Loteria" className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        {JOGOS.map((j) => (
          <button key={j} type="button" aria-pressed={tipo === j} onClick={() => setTipo(j)} className={`py-3 rounded-xl border-2 font-black text-sm ${tipo === j ? `${LOTTERY_CONFIGS[j].color} text-white border-transparent` : 'bg-white border-slate-200 text-slate-700'}`}>
            {LOTTERY_CONFIGS[j].name}
          </button>
        ))}
      </div>
      {tipo === 'MEGA_SENA' ? <Statistics onSave={onSave} /> : <EstatisticasLoteria key={tipo} type={tipo} />}
    </>
  );
};

export default Estatisticas;
