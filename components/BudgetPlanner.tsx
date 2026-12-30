import React, { useMemo, useState } from 'react';
import { LotteryConfig, Game, LotteryType } from '../types';
import { completarExtra } from '../lib/extras';
import { Combinacao, combinar, montar, sortear, umTamanho } from '../lib/orcamento';
import { Calculator, Check, ChevronRight, Coins, Info, Minus, Plus } from 'lucide-react';

interface BudgetPlannerProps {
  config: LotteryConfig;
  type: LotteryType;
  onSave: (games: Game[]) => void;
  vagas: number; // quantos jogos ainda cabem no Histórico
}

const LIMITE = 100; // o Histórico guarda até 100 jogos
const POR_VEZ = 6;
const reais = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const jogos = (n: number) => `${n.toLocaleString('pt-BR')} ${n === 1 ? 'jogo' : 'jogos'}`;

const Total: React.FC<{ c: Combinacao }> = ({ c }) => (
  <dl className="mt-4 pt-3 border-t border-slate-200 text-sm space-y-1">
    <div className="flex justify-between gap-2"><dt className="text-slate-600">Total: {jogos(c.jogos)}</dt><dd className="font-black text-slate-800">{reais(c.custo)}</dd></div>
    <div className="flex justify-between gap-2"><dt className="text-slate-600">Troco</dt><dd className="font-black text-emerald-700">{c.sobra > 0 ? reais(c.sobra) : 'usa todo o valor'}</dd></div>
  </dl>
);

const Gerar: React.FC<{ c: Combinacao; onGerar: (c: Combinacao) => void }> = ({ c, onGerar }) => (
  c.jogos > LIMITE
    ? <p className="mt-4 text-xs text-slate-600">São mais de {LIMITE} jogos, e o Histórico guarda até {LIMITE}. Por isso, esta opção é só para consulta.</p>
    : (
      <button type="button" disabled={c.jogos === 0} onClick={() => onGerar(c)} className="mt-4 w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white py-3 rounded-xl font-black text-sm">
        {c.jogos <= 1 ? 'Gerar este jogo' : `Gerar estes ${c.jogos} jogos`} <ChevronRight size={16} />
      </button>
    )
);

const Cartao: React.FC<{ c: Combinacao; onGerar: (c: Combinacao) => void }> = ({ c, onGerar }) => (
  <li className="flex flex-col justify-between bg-slate-50 border border-slate-200 rounded-2xl p-4">
    <div>
      <ul className="space-y-2">
        {c.partes.map((p) => (
          <li key={p.numbers} className="flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="text-slate-800"><strong className="text-lg font-black">{jogos(p.quantos)}</strong> com {p.numbers} dezenas</span>
            <span className="text-xs text-slate-500 whitespace-nowrap">{reais(p.price)} cada</span>
          </li>
        ))}
      </ul>
      <Total c={c} />
    </div>
    <Gerar c={c} onGerar={onGerar} />
  </li>
);

/** A pessoa escolhe quantos jogos quer de cada tamanho e vê quanto ainda sobra */
const DoMeuJeito: React.FC<{ valor: number; config: LotteryConfig; onGerar: (c: Combinacao) => void }> = ({ valor, config, onGerar }) => {
  const [quantos, setQuantos] = useState<Record<number, number>>({});
  const c = montar(valor, config.prices.map((p) => ({ ...p, quantos: quantos[p.numbers] ?? 0 })));
  const cabe = (preco: number) => Math.round(c.sobra * 100) >= Math.round(preco * 100);
  const mudar = (n: number, v: number) => setQuantos((q) => ({ ...q, [n]: Math.max(0, (q[n] ?? 0) + v) }));
  const menor = config.prices[0]!;
  const completa = Math.floor(Math.round(c.sobra * 100) / Math.round(menor.price * 100));
  const botao = 'w-11 h-11 flex items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 disabled:opacity-30';
  return (
    <div className="max-w-md bg-slate-50 border border-slate-200 rounded-2xl p-4">
      <p className="text-sm text-slate-600">Escolha quantos jogos quer de cada tamanho.</p>
      <ul className="mt-3 space-y-3">
        {config.prices.filter((p) => p.price <= valor).map((p) => {
          const q = quantos[p.numbers] ?? 0;
          return (
            <li key={p.numbers} className="flex items-center justify-between gap-2">
              <span className="text-sm font-black text-slate-800">{p.numbers} dezenas <span className="block text-xs font-normal text-slate-500">{reais(p.price)} cada</span></span>
              <span className="flex items-center gap-2">
                <button type="button" className={botao} disabled={q === 0} aria-label={`Tirar um jogo de ${p.numbers} dezenas`} onClick={() => mudar(p.numbers, -1)}><Minus size={18} /></button>
                <span aria-live="polite" className="min-w-8 text-center text-lg font-black text-slate-800">{q}</span>
                <button type="button" className={botao} disabled={!cabe(p.price)} aria-label={`Pôr um jogo de ${p.numbers} dezenas`} onClick={() => mudar(p.numbers, 1)}><Plus size={18} /></button>
              </span>
            </li>
          );
        })}
      </ul>
      {completa > 0 && (
        <button type="button" onClick={() => mudar(menor.numbers, completa)} className="mt-3 text-sm font-bold text-emerald-700 underline text-left">
          Usar o troco: mais {jogos(completa)} com {menor.numbers} dezenas
        </button>
      )}
      <Total c={c} />
      <Gerar c={c} onGerar={onGerar} />
    </div>
  );
};

type Modo = 'misturar' | 'um' | 'meu';

const BudgetPlanner: React.FC<BudgetPlannerProps> = ({ config, onSave, type, vagas }) => {
  const [texto, setTexto] = useState('');
  const [modo, setModo] = useState<Modo>('misturar');
  const [mostrar, setMostrar] = useState(POR_VEZ);
  const [aviso, setAviso] = useState('');
  const valor = Math.max(0, Number(texto) || 0);
  const minimo = config.prices[0]!.price;
  const variosTamanhos = config.prices.length > 1;
  const visto = variosTamanhos ? modo : 'um';

  const lista = useMemo(
    () => (visto === 'misturar' ? combinar(valor, config.prices) : umTamanho(valor, config.prices)),
    [valor, config, visto],
  );

  const gerar = (c: Combinacao) => {
    const saem = c.jogos - vagas;
    if (saem > 0 && !window.confirm(`O Histórico guarda até ${LIMITE} jogos. Para caber, ${saem === 1 ? 'o jogo mais antigo vai sair' : `os ${saem} jogos mais antigos vão sair`}. Continuar?`)) return;
    onSave(sortear(c, config.rangeMax).map((j) => ({
      id: Math.random().toString(36).slice(2, 11).toUpperCase(),
      lotteryType: type,
      numbers: j.numbers,
      numDezenas: j.numbers.length,
      timestamp: Date.now(),
      cost: j.price,
      ...completarExtra(type),
    })));
    setAviso(`${c.jogos === 1 ? '1 jogo foi para' : `${c.jogos} jogos foram para`} o seu Histórico.`);
  };

  const trocar = (m: Modo) => { setModo(m); setMostrar(POR_VEZ); setAviso(''); };

  return (
    <div className="bg-white p-4 sm:p-8 rounded-3xl shadow-sm border border-slate-200">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800">Quantos jogos dá para fazer?</h2>
          <p className="text-sm text-slate-600">Coloque o valor e veja como dividir em jogos {type === 'DIA_DE_SORTE' ? 'do' : 'da'} {config.name}.</p>
        </div>
        <label className="bg-emerald-50 p-4 rounded-2xl flex items-center gap-4 border border-emerald-200 w-full md:w-80">
          <span className="bg-emerald-600 p-3 rounded-xl text-white"><Coins size={24} /></span>
          <span className="flex-1 min-w-0">
            <span className="text-xs font-black text-emerald-700 block">Meu orçamento</span>
            <span className="flex items-center text-2xl font-black text-emerald-900">
              R$
              <input
                type="number" inputMode="decimal" min="0" step="0.01" placeholder="0,00" value={texto}
                onChange={(e) => { setTexto(e.target.value); setMostrar(POR_VEZ); setAviso(''); }}
                className="ml-1 w-full min-w-0 bg-transparent outline-none placeholder:text-emerald-300"
              />
            </span>
          </span>
        </label>
      </div>

      {valor === 0 ? (
        <div className="flex flex-col items-center py-14 px-4 bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 text-center">
          <Calculator size={48} className="text-slate-300 mb-3" />
          <p className="text-sm text-slate-600 max-w-xs">Digite quanto quer gastar para ver os jogos que cabem no valor.</p>
        </div>
      ) : valor < minimo ? (
        <div className="py-14 px-4 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200">
          <Info size={40} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-700 font-black">Falta um pouco</p>
          <p className="text-sm text-slate-600 mt-1">O jogo mais barato {type === 'DIA_DE_SORTE' ? 'do' : 'da'} {config.name} custa {reais(minimo)}.</p>
        </div>
      ) : (
        <>
          {variosTamanhos && (
            <div role="group" aria-label="Como dividir o valor" className="flex gap-1 bg-slate-100 p-1 rounded-xl max-w-lg mb-4">
              {([['misturar', 'Misturar tamanhos'], ['um', 'Só um tamanho'], ['meu', 'Do meu jeito']] as [Modo, string][]).map(([m, nome]) => (
                <button key={m} type="button" aria-pressed={modo === m} onClick={() => trocar(m)} className={`flex-1 px-2 py-2.5 rounded-lg text-xs sm:text-sm font-bold ${modo === m ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-slate-200'}`}>{nome}</button>
              ))}
            </div>
          )}
          <div role="status">
            {aviso && <p className="mb-4 flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-3 py-2 text-sm font-bold"><Check size={16} className="flex-shrink-0" /> {aviso}</p>}
          </div>
          {visto === 'meu' ? (
            <DoMeuJeito key={`${type}-${valor}`} valor={valor} config={config} onGerar={gerar} />
          ) : (
            <>
              <ul className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {lista.slice(0, mostrar).map((c) => <Cartao key={c.partes.map((p) => `${p.quantos}x${p.numbers}`).join()} c={c} onGerar={gerar} />)}
              </ul>
              {lista.length > mostrar && (
                <button type="button" onClick={() => setMostrar((m) => m + POR_VEZ)} className="mt-4 w-full sm:w-auto px-5 py-3 rounded-xl border border-slate-300 text-sm font-black text-slate-700 hover:bg-slate-50">Ver mais opções</button>
              )}
            </>
          )}
          {variosTamanhos && (
            <p className="mt-4 text-xs text-slate-600">Um jogo com mais dezenas custa mais porque vale por vários jogos simples. Gastando o mesmo valor, a chance do prêmio principal é praticamente a mesma em qualquer opção.</p>
          )}
        </>
      )}
    </div>
  );
};

export default BudgetPlanner;
