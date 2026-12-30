import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Layers, Loader2, Lock } from 'lucide-react';
import { SorteioEspecial } from '../lib/estatisticas';
import { Game } from '../types';
import AnaliseVirada from './AnaliseVirada';
import MontadorJogo from './MontadorJogo';
import Desdobrador from './Desdobrador';
import { LOTTERY_CONFIGS } from '../constants';
import { tabela } from '../lib/montador';

const GUARDADA = 'analise_senha';
const ler = () => { try { return localStorage.getItem(GUARDADA) || ''; } catch { return ''; } };
const guardar = (s: string) => { try { if (s) localStorage.setItem(GUARDADA, s); else localStorage.removeItem(GUARDADA); } catch { /* só não lembra */ } };

const AnaliseTrancada: React.FC<{ viradas: SorteioEspecial[]; normais: number[]; onSave: (jogos: Game[]) => void; vagas: number }> = ({ viradas, normais, onSave, vagas }) => {
  const estatisticas = useMemo(() => tabela(viradas, normais), [viradas, normais]);
  const [digitada, setDigitada] = useState('');
  const [faixas, setFaixas] = useState<Record<string, string> | null>(null);
  const [erro, setErro] = useState('');
  const [abrindo, setAbrindo] = useState(false);

  const abrir = useCallback(async (senha: string) => {
    setAbrindo(true);
    setErro('');
    try {
      const r = await fetch('/api/analise', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ senha }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.faixas) { guardar(senha); setFaixas(d.faixas); }
      else {
        if (r.status === 401) guardar('');
        setErro(d.error || 'Não consegui abrir agora. Tente de novo.');
      }
    } catch { setErro('Sem conexão. Tente de novo.'); }
    setDigitada('');
    setAbrindo(false);
  }, []);

  // quem já entrou não digita de novo; se o dono trocou a senha, fecha
  useEffect(() => { const s = ler(); if (s) abrir(s); }, [abrir]);

  if (faixas) return (
    <>
      <MontadorJogo viradas={viradas} normais={normais} onSave={onSave} />
      <section className="border-2 border-emerald-600 rounded-2xl overflow-hidden">
        <div className="px-4 pt-4 sm:px-8">
          <h3 className="flex items-center gap-2 font-black text-slate-800"><Layers size={18} className="flex-shrink-0 text-emerald-600" /> Desdobramento com as estatísticas</h3>
          <p className="mt-1 text-sm text-slate-600">Marque suas dezenas no volante e veja todos os jogos. Depois, se quiser, fique só com os melhores.</p>
        </div>
        <Desdobrador config={LOTTERY_CONFIGS.MEGA_SENA} type="MEGA_SENA" onSave={onSave} vagas={vagas} estatisticas={estatisticas} />
      </section>
      <AnaliseVirada viradas={viradas.map((v) => ({ ...v, faixas: v.faixas || faixas[v.numero] }))} />
      <button type="button" onClick={() => { guardar(''); setFaixas(null); }} className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 py-1">
        <Lock size={14} /> Trancar as análises neste aparelho
      </button>
    </>
  );

  return (
    <section className="border border-slate-200 rounded-2xl p-4 bg-slate-50">
      <h3 className="flex items-center gap-2 font-black text-slate-800"><Lock size={18} className="text-emerald-600" /> Análises e jogos da Virada</h3>
      <p className="mt-1 text-sm text-slate-600">Monte jogos, faça desdobramentos com as estatísticas e veja a receita de cada Virada. Só abre com senha.</p>
      <form onSubmit={(e) => { e.preventDefault(); abrir(digitada); }} className="mt-3 flex items-end gap-2 max-w-xs">
        <label className="flex-1 min-w-0 text-xs font-bold text-slate-500">
          Senha de 4 números
          <input
            type="password" inputMode="numeric" autoComplete="off" required maxLength={4} pattern="[0-9]{4}" title="4 números"
            value={digitada} onChange={(e) => setDigitada(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className="mt-1 w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-lg tracking-[0.4em] text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </label>
        <button disabled={abrindo} className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-black rounded-xl px-4 py-3 text-sm">
          {abrindo && <Loader2 size={16} className="animate-spin" />} Abrir
        </button>
      </form>
      {erro && <p role="alert" className="mt-2 text-sm text-red-700">{erro}</p>}
    </section>
  );
};

export default AnaliseTrancada;
