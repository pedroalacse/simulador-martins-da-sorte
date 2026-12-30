import React, { useEffect, useState } from 'react';
import { CalendarDays, Clock, Clover, Divide, Info, Loader2, Repeat, TrendingDown, TrendingUp } from 'lucide-react';
import { LOTTERY_CONFIGS } from '../constants';
import { combinacoes } from '../lib/desdobrar';
import { MESES } from '../lib/extras';
import { Resumo, TipoComBase, atualizarResumo, resumoSalvo, sorteadas } from '../lib/estatisticasLoterias';
import { perfilDoResumo } from '../lib/estatisticasLoterias';
import { relatorioLoteria } from '../lib/relatorioLoteria';
import ResumoLoteria from './ResumoLoteria';
import { Bola, Cartao, Ranking, TodasDezenas } from './Statistics';

const pct = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const qtd = (n: number, um: string, varios: string) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;

// Barras com a porcentagem real e, ao lado, a que o puro acaso daria
const Barras: React.FC<{ linhas: { nome: string; vezes: number; acaso: number }[] }> = ({ linhas }) => {
  const total = linhas.reduce((s, l) => s + l.vezes, 0);
  const maior = Math.max(...linhas.map((l) => l.vezes));
  return (
    <ul className="space-y-2">
      {linhas.filter((l) => l.vezes > 0).map((l) => (
        <li key={l.nome}>
          <div className="flex justify-between gap-2 text-sm text-slate-700">
            <span className="font-bold">{l.nome}</span>
            <span className="whitespace-nowrap"><strong>{pct((100 * l.vezes) / total)}</strong> <span className="text-xs text-slate-500">(acaso: {pct(100 * l.acaso)})</span></span>
          </div>
          <div className="mt-1 h-2 bg-slate-100 rounded"><div className="h-2 bg-emerald-600 rounded" style={{ width: `${(100 * l.vezes) / maior}%` }} /></div>
        </li>
      ))}
    </ul>
  );
};

const Contagem: React.FC<{ itens: { nome: string; vezes: number }[] }> = ({ itens }) => (
  <ol className="grid grid-cols-2 sm:grid-cols-3 gap-2">
    {[...itens].sort((a, b) => b.vezes - a.vezes).map((i) => (
      <li key={i.nome} className="bg-slate-50 rounded-xl px-3 py-2 text-sm text-slate-700"><strong className="block text-slate-800">{i.nome}</strong>{qtd(i.vezes, 'vez', 'vezes')}</li>
    ))}
  </ol>
);

const EstatisticasLoteria: React.FC<{ type: TipoComBase }> = ({ type }) => {
  const cfg = LOTTERY_CONFIGS[type];
  const [d, setD] = useState<Resumo>(() => resumoSalvo(type));
  const [busca, setBusca] = useState<'buscando' | 'ok' | 'erro'>('buscando');

  useEffect(() => {
    let ativo = true;
    atualizarResumo(type)
      .then((r) => { if (ativo) { setD(r); setBusca('ok'); } })
      .catch(() => { if (ativo) setBusca('erro'); });
    return () => { ativo = false; };
  }, [type]);

  const k = sorteadas(type);
  const n = cfg.rangeMax;
  const ordem = d.contagem.map((q, i) => ({ n: i + 1, q })).sort((a, b) => b.q - a.q || a.n - b.n);
  const atrasadas = d.visto.map((v, i) => ({ n: i + 1, q: d.ate - v })).sort((a, b) => b.q - a.q || a.n - b.n).slice(0, 10);
  const todos = combinacoes(n, k);
  const nPares = Math.floor(n / 2);

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-5 md:p-8 border-b border-slate-100 bg-slate-50/50">
        <h2 className="text-2xl font-black text-slate-800 tracking-tight">Estatísticas: {cfg.name}</h2>
        <dl className="mt-3 grid grid-cols-2 gap-2 max-w-md">
          {[['Primeiro concurso', d.inicio, 1], ['Último concurso', d.dataAte, d.ate]].map(([t, data, num]) => (
            <div key={t} className="bg-white border border-slate-200 rounded-xl px-3 py-2">
              <dt className="text-xs text-slate-500">{t}</dt>
              <dd className="font-black text-slate-800">{data}</dd>
              <dd className="text-xs text-slate-500">nº {num}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-slate-500">Atualiza sozinho com os sorteios novos da Caixa.</p>
        {busca === 'buscando' && <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Loader2 size={12} className="animate-spin" /> Procurando sorteios novos na Caixa...</p>}
        {busca === 'erro' && <p className="mt-1 text-xs text-amber-700">Não consegui falar com a Caixa agora. Pode faltar algum sorteio recente.</p>}
      </div>

      <div className="p-4 md:p-8 space-y-4">
        <div className="flex gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-3">
          <Info className="text-amber-600 flex-shrink-0" size={18} />
          <p className="text-xs text-amber-900 leading-relaxed"><strong>É só curiosidade.</strong> Cada sorteio começa do zero: todas as dezenas têm a mesma chance, tenham saído muito, pouco ou estejam atrasadas.</p>
        </div>
        <ResumoLoteria nome={cfg.name} perfil={perfilDoResumo(d)} pdf={() => relatorioLoteria(cfg.name, perfilDoResumo(d), d.ate, d.dataAte)} arquivo={`resumo-${type.toLowerCase().replace(/_/g, '-')}.pdf`} />
        <p className="text-sm text-slate-600">
          {qtd(d.sorteios, 'sorteio', 'sorteios')}{type === 'DUPLA_SENA' && ', porque cada concurso tem 2'}, com {k} dezenas cada. Em média, cada dezena saiu {Math.round((d.sorteios * k) / n).toLocaleString('pt-BR')} vezes.
        </p>
        <div className="grid md:grid-cols-2 gap-4">
          <Cartao titulo="Mais repetidas" icone={<TrendingUp size={18} className="text-emerald-600" />}><Ranking itens={ordem.slice(0, 10)} cor="bg-emerald-600" /></Cartao>
          <Cartao titulo="Menos repetidas" icone={<TrendingDown size={18} className="text-slate-500" />}><Ranking itens={ordem.slice(-10).reverse()} cor="bg-slate-500" /></Cartao>
          <Cartao titulo="Mais atrasadas" icone={<Clock size={18} className="text-amber-700" />}>
            <p className="text-xs text-slate-500 mb-3">Há quantos concursos a dezena não sai.</p>
            <ol className="grid grid-cols-2 gap-2">
              {atrasadas.map((a) => <li key={a.n} className="flex items-center gap-2"><Bola n={a.n} cor="bg-amber-700" /><span className="text-sm font-bold text-slate-600">{a.q}</span></li>)}
            </ol>
          </Cartao>
          <Cartao titulo="Pares e ímpares" icone={<Divide size={18} className="text-emerald-600" />}>
            <Barras linhas={d.pares.map((v, p) => ({
              nome: `${qtd(p, 'par', 'pares')} e ${qtd(k - p, 'ímpar', 'ímpares')}`,
              vezes: v,
              acaso: (combinacoes(nPares, p) * combinacoes(n - nPares, k - p)) / todos,
            }))} />
          </Cartao>
          <Cartao titulo="Repetidas do concurso anterior" icone={<Repeat size={18} className="text-emerald-600" />}>
            <p className="text-xs text-slate-500 mb-3">Quantas dezenas do sorteio já tinham saído no concurso de antes{type === 'DUPLA_SENA' && ' (1º sorteio com 1º, 2º com 2º)'}.</p>
            <Barras linhas={d.repetidas.map((v, r) => ({
              nome: r === 0 ? 'Nenhuma' : qtd(r, 'dezena', 'dezenas'),
              vezes: v,
              acaso: (combinacoes(k, r) * combinacoes(n - k, k - r)) / todos,
            }))} />
          </Cartao>
          {d.trevos.length > 0 && <Cartao titulo="Trevos" icone={<Clover size={18} className="text-emerald-600" />}><Contagem itens={d.trevos.map((v, i) => ({ nome: `Trevo ${i + 1}`, vezes: v }))} /></Cartao>}
          {d.meses.length > 0 && <Cartao titulo="Mês da Sorte" icone={<CalendarDays size={18} className="text-emerald-600" />}><Contagem itens={d.meses.map((v, i) => ({ nome: MESES[i], vezes: v }))} /></Cartao>}
        </div>
        <TodasDezenas contagem={d.contagem} />
        <section className="border border-slate-200 rounded-2xl p-4">
          <h3 className="font-black text-slate-800">Último resultado</h3>
          {d.ultimas.map((l, i) => (
            <div key={i} className="mt-2">
              {d.ultimas.length > 1 && <p className="text-xs font-bold text-slate-500 mb-1">{i + 1}º sorteio</p>}
              <div className="flex flex-wrap gap-1.5">{l.map((x) => <Bola key={x} n={x} />)}</div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
};

export default EstatisticasLoteria;
