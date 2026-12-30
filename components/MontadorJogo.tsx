import React, { useMemo, useState } from 'react';
import { Check, Plus, RotateCcw, Save, Wand2, X } from 'lucide-react';
import { Game } from '../types';
import { LOTTERY_CONFIGS } from '../constants';
import { SorteioEspecial } from '../lib/estatisticas';
import Cartela from './Cartela';
import { Escolhida, Paridade, Pedido, TIPOS, Tipo, atender, montar, tabela } from '../lib/montador';

const fmt = (n: number) => String(n).padStart(2, '0');
const PARIDADES: { id: Paridade; nome: string }[] = [
  { id: 'tanto', nome: 'Tanto faz' },
  { id: 'par', nome: 'Par' },
  { id: 'impar', nome: 'Ímpar' },
];
const nomeDo = (p: Pedido | null) => {
  if (!p) return 'Escolha do simulador';
  if ('minha' in p) return 'Sua dezena';
  return TIPOS.find((t) => t.id === p.tipo)!.nome + (p.paridade === 'tanto' ? '' : p.paridade === 'par' ? ', par' : ', ímpar');
};
const PRECOS = LOTTERY_CONFIGS.MEGA_SENA.prices;
const reais = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
// quantos jogos de 6 dezenas cabem em um jogo de n dezenas
const jogosDe6 = (n: number) => { let r = 1; for (let i = 0; i < 6; i++) r = (r * (n - i)) / (i + 1); return Math.round(r); };
const campo = 'mt-1 block w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500';
const botaoMais = 'flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-black bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white';

const MontadorJogo: React.FC<{ viradas: SorteioEspecial[]; normais: number[]; onSave: (jogos: Game[]) => void }> = ({ viradas, normais, onSave }) => {
  const dezenas = useMemo(() => tabela(viradas, normais), [viradas, normais]);
  const [total, setTotal] = useState(6);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [tipo, setTipo] = useState<Tipo>('virada_mais');
  const [paridade, setParidade] = useState<Paridade>('tanto');
  const [minha, setMinha] = useState('');
  const [jogo, setJogo] = useState<Escolhida[] | null>(null);
  const [aviso, setAviso] = useState('');
  const [salvo, setSalvo] = useState(false);
  const cheio = pedidos.length >= total;
  const preco = PRECOS.find((p) => p.numbers === total)!.price;
  const jogos = jogosDe6(total);

  const mudar = (novos: Pedido[]) => { setPedidos(novos); setJogo(null); setAviso(''); setSalvo(false); };
  const mudarTotal = (n: number) => {
    if (n < pedidos.length) { setAviso(`Você já pediu ${pedidos.length} dezenas. Tire algumas antes de diminuir o jogo.`); return; }
    setTotal(n); setJogo(null); setAviso(''); setSalvo(false);
  };
  const adicionar = (p: Pedido) => {
    if (cheio) return false;
    if (!atender(dezenas, [...pedidos, p])) { setAviso('Não há mais dezenas desse tipo. Escolha outro tipo.'); return false; }
    mudar([...pedidos, p]);
    return true;
  };
  const adicionarMinha = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(minha);
    if (!(n >= 1 && n <= 60)) { setAviso('Digite uma dezena de 01 a 60.'); return; }
    if (pedidos.some((p) => 'minha' in p && p.minha === n)) { setAviso(`A dezena ${fmt(n)} já está no jogo.`); return; }
    if (adicionar({ minha: n })) setMinha('');
  };
  const criar = () => { setJogo(montar(dezenas, pedidos, total)); setSalvo(false); setAviso(''); };
  const salvar = () => {
    if (!jogo || salvo) return;
    onSave([{
      id: Math.random().toString(36).slice(2, 11).toUpperCase(),
      lotteryType: 'MEGA_SENA',
      numbers: jogo.map((d) => d.n),
      numDezenas: total,
      timestamp: Date.now(),
      cost: preco,
      source: 'Estatísticas',
    }]);
    setSalvo(true);
  };
  const faltam = total - pedidos.length;

  return (
    <section className="border-2 border-emerald-600 rounded-2xl p-4">
      <h3 className="flex items-center gap-2 font-black text-slate-800"><Wand2 size={18} className="text-emerald-600" /> Monte seu jogo com as estatísticas</h3>
      <p className="mt-1 text-sm text-slate-600">Escolha o tamanho do jogo, peça dezenas pelo tipo ou coloque as suas. O que faltar, o simulador completa.</p>

      <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
        <label className="text-xs font-bold text-slate-600">Quantas dezenas no jogo?
          <select value={total} onChange={(e) => mudarTotal(Number(e.target.value))} className={campo}>
            {PRECOS.map((p) => <option key={p.numbers} value={p.numbers}>{p.numbers} dezenas: {reais(p.price)}</option>)}
          </select>
        </label>
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-3">
          <span className="text-sm font-bold text-slate-700">Valor do jogo</span>
          <strong className="text-2xl font-black text-emerald-800">{reais(preco)}</strong>
        </div>
        <p className="mt-1 text-xs text-slate-600">Chance de acertar as 6: 1 em {Math.round(50063860 / jogos).toLocaleString('pt-BR')}.{jogos > 1 && ` Vale por ${jogos.toLocaleString('pt-BR')} jogos de 6 dezenas.`}</p>
      </div>

      <div className="mt-4 grid sm:grid-cols-[2fr_1fr_auto] gap-2 items-end">
        <label className="text-xs font-bold text-slate-500">Tipo de dezena
          <select value={tipo} onChange={(e) => setTipo(e.target.value as Tipo)} className={campo}>
            {TIPOS.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </label>
        <label className="text-xs font-bold text-slate-500">Par ou ímpar
          <select value={paridade} onChange={(e) => setParidade(e.target.value as Paridade)} className={campo}>
            {PARIDADES.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </label>
        <button type="button" disabled={cheio} onClick={() => adicionar({ tipo, paridade })} className={botaoMais}><Plus size={16} /> Adicionar</button>
      </div>
      <form onSubmit={adicionarMinha} className="mt-3 flex gap-2 items-end">
        <label className="flex-1 min-w-0 text-xs font-bold text-slate-500">Uma dezena sua (01 a 60)
          <input inputMode="numeric" autoComplete="off" maxLength={2} value={minha} onChange={(e) => setMinha(e.target.value.replace(/\D/g, '').slice(0, 2))} className={campo} />
        </label>
        <button disabled={cheio || !minha} className={botaoMais}><Plus size={16} /> Adicionar</button>
      </form>
      {aviso && <p role="alert" className="mt-2 text-sm text-red-700">{aviso}</p>}

      <div className="mt-4 bg-slate-50 rounded-xl p-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-slate-500">Seu pedido ({pedidos.length} de {total})</p>
          {pedidos.length > 0 && <button type="button" onClick={() => mudar([])} className="text-xs font-bold text-red-700 px-2 py-1">Limpar</button>}
        </div>
        <ul className="mt-1 space-y-1.5">
          {pedidos.map((p, i) => (
            <li key={i} className="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg pl-3 text-sm text-slate-700">
              <span>{'minha' in p ? <>Sua dezena: <strong>{fmt(p.minha)}</strong></> : nomeDo(p)}</span>
              <button type="button" onClick={() => mudar(pedidos.filter((_, j) => j !== i))} aria-label={`Tirar ${nomeDo(p)}`} className="p-2.5 text-slate-500 hover:text-red-700"><X size={16} /></button>
            </li>
          ))}
        </ul>
        {faltam > 0 && <p className="mt-2 text-sm text-slate-600">{pedidos.length === 0 ? `Sem pedido, o simulador escolhe as ${total}.` : `O simulador escolhe ${faltam === 1 ? 'a última' : `as outras ${faltam}`}.`}</p>}
      </div>

      <button type="button" onClick={criar} className="mt-3 w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 text-white font-black rounded-xl py-3">
        {jogo ? <><RotateCcw size={18} /> Criar outro jogo</> : <><Wand2 size={18} /> Criar jogo</>}
      </button>

      {jogo && (
        <div className="mt-4" aria-live="polite">
          <Cartela type="MEGA_SENA" marcadas={jogo.map((d) => d.n)} />
          <ul className="mt-3 divide-y divide-slate-100 border-y border-slate-100">
            {jogo.map((d) => (
              <li key={d.n} className="flex items-center gap-3 py-2">
                <span className={`w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-full font-black text-white ${d.pedido ? 'bg-emerald-600' : 'bg-slate-500'}`}>{fmt(d.n)}</span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-slate-800">{nomeDo(d.pedido)}</span>
                  <span className="block text-xs text-slate-500">Virada: {d.virada === 0 ? 'nunca' : `${d.virada}x`}. Mega normal: {d.normais}x</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex items-baseline justify-between text-sm font-bold text-slate-700">Jogo de {total} dezenas <strong className="text-lg font-black text-emerald-800">{reais(preco)}</strong></p>
          <button type="button" onClick={salvar} disabled={salvo} className="mt-3 w-full flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 disabled:bg-slate-100 disabled:text-emerald-700 text-white font-black rounded-xl py-3">
            {salvo ? <><Check size={18} /> Salvo no Histórico</> : <><Save size={18} /> Salvar no Histórico</>}
          </button>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-500">Para completar, o simulador sorteia dezenas e fica com a mistura mais parecida com a mais provável: novas e já sorteadas na Virada, as que mais e menos saem, pares e ímpares. Escolher pelas estatísticas não aumenta a chance: ela só depende da quantidade de dezenas.</p>
    </section>
  );
};

export default MontadorJogo;
