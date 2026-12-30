import React, { useState } from 'react';
import { LOTTERY_CONFIGS } from '../constants';
import { Game, LotteryType } from '../types';
import Statistics from './Statistics';
import EstatisticasLoteria from './EstatisticasLoteria';

const JOGOS = Object.keys(LOTTERY_CONFIGS) as LotteryType[];

// Escolha da loteria nas Estatísticas
const Estatisticas: React.FC<{ onSave: (jogos: Game[]) => void; vagas: number }> = ({ onSave, vagas }) => {
  const [tipo, setTipo] = useState<LotteryType>('MEGA_SENA');
  return (
    <>
      <div role="group" aria-label="Loteria" className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
        {JOGOS.map((j) => (
          <button key={j} type="button" aria-pressed={tipo === j} onClick={() => setTipo(j)} className={`py-3 rounded-xl border-2 font-black text-sm ${tipo === j ? `${LOTTERY_CONFIGS[j].color} text-white border-transparent` : 'bg-white border-slate-200 text-slate-700'}`}>
            {LOTTERY_CONFIGS[j].name}
          </button>
        ))}
      </div>
      {tipo === 'MEGA_SENA' ? <Statistics onSave={onSave} vagas={vagas} /> : <EstatisticasLoteria key={tipo} type={tipo} />}
    </>
  );
};

export default Estatisticas;
