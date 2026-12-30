import React, { useMemo } from 'react';
import { Layers, Lock } from 'lucide-react';
import { SorteioEspecial } from '../lib/estatisticas';
import { Game } from '../types';
import AnaliseVirada from './AnaliseVirada';
import MontadorJogo from './MontadorJogo';
import Desdobrador from './Desdobrador';
import ResumoVirada from './ResumoVirada';
import { FormSenha, useSenhaAnalise } from './SenhaAnalise';
import { LOTTERY_CONFIGS } from '../constants';
import { tabela } from '../lib/montador';

const AnaliseTrancada: React.FC<{ viradas: SorteioEspecial[]; normais: number[]; onSave: (jogos: Game[]) => void; vagas: number }> = ({ viradas, normais, onSave, vagas }) => {
  const estatisticas = useMemo(() => tabela(viradas, normais), [viradas, normais]);
  const senha = useSenhaAnalise();
  const { faixas } = senha;

  if (faixas) return (
    <>
      <ResumoVirada viradas={viradas} />
      <MontadorJogo viradas={viradas} normais={normais} onSave={onSave} />
      <section className="border-2 border-emerald-600 rounded-2xl overflow-hidden">
        <div className="px-4 pt-4 sm:px-8">
          <h3 className="flex items-center gap-2 font-black text-slate-800"><Layers size={18} className="flex-shrink-0 text-emerald-600" /> Desdobramento com as estatísticas</h3>
          <p className="mt-1 text-sm text-slate-600">Marque suas dezenas no volante e veja todos os jogos. Depois, se quiser, fique só com os melhores.</p>
        </div>
        <Desdobrador config={LOTTERY_CONFIGS.MEGA_SENA} type="MEGA_SENA" onSave={onSave} vagas={vagas} estatisticas={estatisticas} />
      </section>
      <AnaliseVirada viradas={viradas.map((v) => ({ ...v, faixas: v.faixas || faixas[v.numero] }))} />
      <button type="button" onClick={senha.trancar} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 py-1">
        <Lock size={14} /> Trancar as análises neste aparelho
      </button>
    </>
  );

  return (
    <section className="border border-slate-200 rounded-2xl p-4 bg-slate-50">
      <h3 className="flex items-center gap-2 font-black text-slate-800"><Lock size={18} className="text-emerald-600" /> Análises e jogos da Virada</h3>
      <p className="mt-1 text-sm text-slate-600">Veja o resumo para montar o seu jogo, baixe o relatório em PDF, faça desdobramentos com as estatísticas e veja a receita de cada Virada. Só abre com senha.</p>
      <FormSenha senha={senha} />
    </section>
  );
};

export default AnaliseTrancada;
