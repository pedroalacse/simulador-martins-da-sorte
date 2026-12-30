import React, { useEffect, useState } from 'react';
import { Loader2, Lock } from 'lucide-react';
import { LOTTERY_CONFIGS } from '../constants';
import { LotteryType } from '../types';
import { Estatisticas, atualizarEstatisticas, estatisticasSalvas } from '../lib/estatisticas';
import { TipoComBase, atualizarResumo, perfilDoResumo, resumoSalvo } from '../lib/estatisticasLoterias';
import { Perfil } from '../lib/perfil';
import { relatorioLoteria } from '../lib/relatorioLoteria';
import ResumoLoteria from './ResumoLoteria';
import ResumoVirada from './ResumoVirada';
import { FormSenha, useSenhaAnalise } from './SenhaAnalise';

interface Dados { perfil: Perfil; ate: number; dataAte: string; mega?: Estatisticas }
const daMega = (e: Estatisticas): Dados => ({ perfil: e.perfil, ate: e.ate, dataAte: e.dataAte, mega: e });
const salvos = (type: LotteryType): Dados => {
  if (type === 'MEGA_SENA') return daMega(estatisticasSalvas());
  const r = resumoSalvo(type);
  return { perfil: perfilDoResumo(r), ate: r.ate, dataAte: r.dataAte };
};
const buscar = async (type: LotteryType): Promise<Dados> => {
  if (type === 'MEGA_SENA') return daMega(await atualizarEstatisticas());
  const r = await atualizarResumo(type as TipoComBase);
  return { perfil: perfilDoResumo(r), ate: r.ate, dataAte: r.dataAte };
};

const Conteudo: React.FC<{ type: LotteryType }> = ({ type }) => {
  const [d, setD] = useState<Dados>(() => salvos(type));
  const [buscando, setBuscando] = useState(true);
  const [virada, setVirada] = useState(false);
  const senha = useSenhaAnalise(type === 'MEGA_SENA');
  const nome = LOTTERY_CONFIGS[type].name;

  useEffect(() => {
    let ativo = true;
    buscar(type).then((x) => { if (ativo) setD(x); }).catch(() => { /* fica com os guardados */ }).finally(() => { if (ativo) setBuscando(false); });
    return () => { ativo = false; };
  }, [type]);

  return (
    <div className="mt-3 space-y-3">
      {d.mega && (
        <div role="group" aria-label="Qual resumo" className="flex gap-1 bg-slate-100 p-1 rounded-xl max-w-md">
          {[false, true].map((v) => (
            <button key={String(v)} type="button" aria-pressed={virada === v} onClick={() => setVirada(v)} className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-2 rounded-lg text-sm font-bold ${virada === v ? 'bg-emerald-700 text-white' : 'text-slate-600 hover:bg-slate-200'}`}>
              {v && !senha.faixas && <Lock size={14} aria-label="Com senha" />} {v ? 'Mega da Virada' : 'Mega-Sena normal'}
            </button>
          ))}
        </div>
      )}
      {virada && d.mega ? (
        senha.faixas ? <ResumoVirada viradas={d.mega.virada} /> : (
          <div className="border border-slate-200 rounded-2xl p-4 bg-white">
            <p className="text-sm text-slate-600">O resumo da Mega da Virada só abre com senha.</p>
            <FormSenha senha={senha} />
          </div>
        )
      ) : (
        <ResumoLoteria nome={nome} perfil={d.perfil} pdf={() => relatorioLoteria(nome, d.perfil, d.ate, d.dataAte)} arquivo={`resumo-${type.toLowerCase().replace(/_/g, '-')}.pdf`} />
      )}
      {buscando
        ? <p className="flex items-center gap-1.5 text-xs text-slate-500"><Loader2 size={12} className="animate-spin" /> Procurando sorteios novos na Caixa...</p>
        : !virada && <p className="text-xs text-slate-500">Até o concurso {d.ate}, de {d.dataAte}.</p>}
    </div>
  );
};

/** No Gerador o resumo começa fechado, para a tela ficar limpa. */
const ResumoNoGerador: React.FC<{ type: LotteryType }> = ({ type }) => {
  const [aberto, setAberto] = useState(false);
  return (
    <details onToggle={(e) => setAberto(e.currentTarget.open)} className="mb-4 border border-slate-200 rounded-2xl p-4 bg-white">
      <summary className="font-black text-slate-800 cursor-pointer">Ver estatísticas {type === 'DIA_DE_SORTE' ? 'do' : 'da'} {LOTTERY_CONFIGS[type].name} antes de jogar</summary>
      {aberto && <Conteudo type={type} />}
    </details>
  );
};

export default ResumoNoGerador;
