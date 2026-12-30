import React, { useEffect, useState } from 'react';
import { Info, TrendingUp, TrendingDown, Ban, Loader2 } from 'lucide-react';
import { Estatisticas, SorteioEspecial, atualizarEstatisticas, contar, estatisticasSalvas } from '../lib/estatisticas';
import { Game } from '../types';
import AnaliseTrancada from './AnaliseTrancada';

type Aba = 'normais' | 'virada' | 'especiais';
const ABAS: { id: Aba; nome: string }[] = [
  { id: 'normais', nome: 'Normais' },
  { id: 'virada', nome: 'Mega da Virada' },
  { id: 'especiais', nome: 'Especiais' },
];
const fmt = (n: number) => String(n).padStart(2, '0');
const vezes = (n: number) => `${n} ${n === 1 ? 'vez' : 'vezes'}`;

export const Bola: React.FC<{ n: number; cor?: string }> = ({ n, cor = 'bg-emerald-600' }) => (
  <span className={`w-9 h-9 flex-shrink-0 flex items-center justify-center text-white font-black rounded-full text-sm ${cor}`}>{fmt(n)}</span>
);

export const Cartao: React.FC<{ titulo: string; icone: React.ReactNode; children: React.ReactNode }> = ({ titulo, icone, children }) => (
  <section className="border border-slate-200 rounded-2xl p-4">
    <h3 className="flex items-center gap-2 font-black text-slate-800 mb-3">{icone} {titulo}</h3>
    {children}
  </section>
);

export const Ranking: React.FC<{ itens: { n: number; q: number }[]; cor: string }> = ({ itens, cor }) => (
  <ol className="grid grid-cols-2 gap-2">
    {itens.map(({ n, q }) => (
      <li key={n} className="flex items-center gap-2">
        <Bola n={n} cor={cor} />
        <span className="text-sm font-bold text-slate-600">{vezes(q)}</span>
      </li>
    ))}
  </ol>
);

// Poucos sorteios dão muito empate: mostra as dezenas agrupadas pela quantidade
const Grupos: React.FC<{ contagem: number[]; minimo: number }> = ({ contagem, minimo }) => {
  const qtds = [...new Set(contagem)].filter((q) => q >= minimo).sort((a, b) => b - a);
  return (
    <div className="space-y-3">
      {qtds.map((q) => (
        <div key={q}>
          <p className="text-xs font-bold text-slate-500 mb-1">{vezes(q)}</p>
          <div className="flex flex-wrap gap-1.5">
            {contagem.map((c, i) => c === q && <Bola key={i} n={i + 1} />)}
          </div>
        </div>
      ))}
    </div>
  );
};

const Sorteios: React.FC<{ lista: SorteioEspecial[] }> = ({ lista }) => (
  <ul className="divide-y divide-slate-100">
    {[...lista].reverse().map((s) => (
      <li key={s.numero} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <p className="font-black text-slate-800 text-sm">{s.nome}</p>
          <p className="text-xs text-slate-500">Concurso {s.numero}, {s.data}</p>
        </div>
        <div className="flex gap-1.5">{s.dezenas.map((n) => <Bola key={n} n={n} />)}</div>
      </li>
    ))}
  </ul>
);

type Filtro = 'todas' | 'pares' | 'impares';
type Ordem = 'numero' | 'mais' | 'menos';
const FILTROS: { id: Filtro; nome: string }[] = [
  { id: 'todas', nome: 'Todas' },
  { id: 'pares', nome: 'Pares' },
  { id: 'impares', nome: 'Ímpares' },
];
const ORDENS: { id: Ordem; nome: string }[] = [
  { id: 'numero', nome: 'Número' },
  { id: 'mais', nome: 'Saíram mais' },
  { id: 'menos', nome: 'Saíram menos' },
];

const Escolha: React.FC<{ titulo: string; opcoes: { id: string; nome: string }[]; valor: string; mudar: (id: any) => void }> = ({ titulo, opcoes, valor, mudar }) => (
  <div role="group" aria-label={titulo}>
    <p className="text-xs font-bold text-slate-500 mb-1">{titulo}</p>
    <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
      {opcoes.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => mudar(o.id)}
          aria-pressed={valor === o.id}
          className={`flex-auto px-1 py-2 min-[350px]:whitespace-nowrap rounded-lg text-xs font-bold transition-all ${valor === o.id ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 hover:bg-slate-200'}`}
        >
          {o.nome}
        </button>
      ))}
    </div>
  </div>
);

export const TodasDezenas: React.FC<{ contagem: number[] }> = ({ contagem }) => {
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [ordem, setOrdem] = useState<Ordem>('numero');
  // Empate na quantidade: a dezena menor vem primeiro
  const lista = contagem
    .map((q, i) => ({ n: i + 1, q }))
    .filter(({ n }) => filtro === 'todas' || (n % 2 === 0) === (filtro === 'pares'))
    .sort((a, b) => (ordem === 'mais' ? b.q - a.q : ordem === 'menos' ? a.q - b.q : 0) || a.n - b.n);
  return (
    <details className="border border-slate-200 rounded-2xl p-4">
      <summary className="font-black text-slate-800 cursor-pointer">Ver as {contagem.length} dezenas</summary>
      <div className="grid sm:grid-cols-2 gap-3 mt-4">
        <Escolha titulo="Quais dezenas" opcoes={FILTROS} valor={filtro} mudar={setFiltro} />
        <Escolha titulo="Ordem" opcoes={ORDENS} valor={ordem} mudar={setOrdem} />
      </div>
      <p className="mt-3 text-xs text-slate-500">O número pequeno é quantas vezes a dezena saiu.</p>
      <ol className="grid grid-cols-5 sm:grid-cols-10 gap-2 mt-2">
        {lista.map(({ n, q }) => (
          <li key={n} className="text-center bg-slate-50 rounded-xl py-2">
            <p className="font-black text-slate-800">{fmt(n)}</p>
            <p className="text-xs text-slate-500">{q}</p>
          </li>
        ))}
      </ol>
    </details>
  );
};

const Statistics: React.FC<{ onSave: (jogos: Game[]) => void; vagas: number }> = ({ onSave, vagas }) => {
  const [aba, setAba] = useState<Aba>('normais');
  const [dados, setDados] = useState<Estatisticas>(estatisticasSalvas);
  const [busca, setBusca] = useState<'buscando' | 'ok' | 'erro'>('buscando');

  useEffect(() => {
    let ativo = true;
    atualizarEstatisticas()
      .then((d) => { if (ativo) { setDados(d); setBusca('ok'); } })
      .catch(() => { if (ativo) setBusca('erro'); });
    return () => { ativo = false; };
  }, []);

  const ordem = dados.normais.map((q, i) => ({ n: i + 1, q })).sort((a, b) => b.q - a.q || a.n - b.n);
  const mais = ordem.slice(0, 10);
  const menos = ordem.slice(-10).sort((a, b) => a.q - b.q || a.n - b.n);
  const virada = contar(dados.virada);
  const juntas = contar([...dados.virada, ...dados.especiais]);
  const nunca = virada.map((q, i) => (q === 0 ? i + 1 : 0)).filter(Boolean);

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-5 md:p-8 border-b border-slate-100 bg-slate-50/50 space-y-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Estatísticas da Mega-Sena</h2>
          <p className="text-sm text-slate-500 font-medium">As dezenas que mais e menos saíram.</p>
          <dl className="mt-3 grid grid-cols-2 gap-2 max-w-md">
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-2">
              <dt className="text-xs text-slate-500">Primeiro concurso</dt>
              <dd className="font-black text-slate-800">11/03/1996</dd>
              <dd className="text-xs text-slate-500">nº 1</dd>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl px-3 py-2">
              <dt className="text-xs text-slate-500">Último concurso</dt>
              <dd className="font-black text-slate-800">{dados.dataAte}</dd>
              <dd className="text-xs text-slate-500">nº {dados.ate}</dd>
            </div>
          </dl>
          <p className="mt-2 text-xs text-slate-500">Atualiza sozinho com os sorteios novos da Caixa.</p>
          {busca === 'buscando' && <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500"><Loader2 size={12} className="animate-spin" /> Procurando sorteios novos na Caixa...</p>}
          {busca === 'erro' && <p className="mt-1 text-xs text-amber-700">Não consegui falar com a Caixa agora. Pode faltar algum sorteio recente.</p>}
        </div>
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl max-w-md">
          {ABAS.map((a) => (
            <button
              key={a.id}
              onClick={() => setAba(a.id)}
              aria-pressed={aba === a.id}
              className={`flex-1 px-2 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all ${aba === a.id ? 'bg-emerald-600 text-white shadow' : 'text-slate-600 hover:bg-slate-200'}`}
            >
              {a.nome}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 md:p-8 space-y-4">
        <div className="flex gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-3">
          <Info className="text-amber-600 flex-shrink-0" size={18} />
          <p className="text-xs text-amber-900 leading-relaxed">
            <strong>É só curiosidade.</strong> Cada sorteio começa do zero: todas as dezenas têm a mesma chance, tenham saído muito ou pouco.
          </p>
        </div>

        {aba === 'normais' && (
          <>
            <p className="text-sm text-slate-600">{dados.totalNormais.toLocaleString('pt-BR')} sorteios, sem contar a Virada e os especiais. Em média, cada dezena saiu {Math.round(dados.totalNormais / 10)} vezes.</p>
            <div className="grid md:grid-cols-2 gap-4">
              <Cartao titulo="Mais repetidas" icone={<TrendingUp size={18} className="text-emerald-600" />}><Ranking itens={mais} cor="bg-emerald-600" /></Cartao>
              <Cartao titulo="Menos repetidas" icone={<TrendingDown size={18} className="text-slate-500" />}><Ranking itens={menos} cor="bg-slate-500" /></Cartao>
            </div>
            <TodasDezenas contagem={dados.normais} />
          </>
        )}

        {aba === 'virada' && (
          <>
            <p className="text-sm text-slate-600">{dados.virada.length} edições: a primeira em {dados.virada[0].data} e a última em {dados.virada[dados.virada.length - 1].data}.</p>
            <div className="grid md:grid-cols-2 gap-4">
              <Cartao titulo="Mais repetidas" icone={<TrendingUp size={18} className="text-emerald-600" />}><Grupos contagem={virada} minimo={3} /></Cartao>
              <Cartao titulo="Nunca saíram na Virada" icone={<Ban size={18} className="text-slate-500" />}>
                <div className="flex flex-wrap gap-1.5">{nunca.map((n) => <Bola key={n} n={n} cor="bg-slate-500" />)}</div>
              </Cartao>
            </div>
            <AnaliseTrancada viradas={dados.virada} normais={dados.normais} onSave={onSave} vagas={vagas} />
            <details className="border border-slate-200 rounded-2xl p-4">
              <summary className="font-black text-slate-800 cursor-pointer">Ver todos os resultados da Virada</summary>
              <Sorteios lista={dados.virada} />
            </details>
          </>
        )}

        {aba === 'especiais' && (
          <>
            <p className="text-sm text-slate-600">Sorteios especiais fora da Mega da Virada.</p>
            <div className="border border-slate-200 rounded-2xl px-4"><Sorteios lista={dados.especiais} /></div>
            <Cartao titulo="Mais repetidas: Virada e especiais juntas" icone={<TrendingUp size={18} className="text-emerald-600" />}><Grupos contagem={juntas} minimo={4} /></Cartao>
          </>
        )}
      </div>
    </div>
  );
};

export default Statistics;
