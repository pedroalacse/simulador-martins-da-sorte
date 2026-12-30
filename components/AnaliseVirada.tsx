import React, { useState } from 'react';
import { FlaskConical, Scale, Sparkles, Table2 } from 'lucide-react';
import { SorteioEspecial, contar } from '../lib/estatisticas';
import { Receita, chance, receitas } from '../lib/analiseVirada';

const fmt = (n: number) => String(n).padStart(2, '0');
const media = (n: number) => n.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const CORES: Record<string, string> = { A: 'bg-emerald-600', B: 'bg-amber-700', C: 'bg-slate-500' };
const ano = (r: Receita) => r.sorteio.nome.replace('Virada ', '');

const Quadro: React.FC<{ titulo: string; icone: React.ReactNode; children: React.ReactNode }> = ({ titulo, icone, children }) => (
  <section className="border border-slate-200 rounded-2xl p-4">
    <h3 className="flex items-center gap-2 font-black text-slate-800 mb-3">{icone} {titulo}</h3>
    {children}
  </section>
);

const Parte: React.FC<{ n: number; texto: string; cor: string }> = ({ n, texto, cor }) => (
  <li className="flex items-center gap-2 text-sm text-slate-700">
    <span className={`w-7 h-7 flex-shrink-0 flex items-center justify-center rounded-lg font-black text-white ${cor}`}>{n}</span>
    {texto}
  </li>
);

const AnaliseVirada: React.FC<{ viradas: SorteioEspecial[] }> = ({ viradas }) => {
  const lista = receitas(viradas);
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const r = lista.find((x) => x.sorteio.numero === escolhido) || lista[lista.length - 1];
  const total = lista.length;
  const soma = (f: (x: Receita) => number, l = lista) => l.reduce((a, x) => a + f(x), 0);
  // na primeira Virada tudo é novidade, então ela não entra na comparação de "já saíram"
  const semPrimeira = lista.slice(1);
  const comparacao = [
    { nome: 'Já tinham saído na Virada', real: soma((x) => x.jaSairam, semPrimeira) / semPrimeira.length, sorte: soma((x) => x.esperadoJaSairam, semPrimeira) / semPrimeira.length },
    { nome: 'Das 20 que mais saem', real: soma((x) => x.mais) / total, sorte: 2 },
    { nome: 'Das 20 do meio', real: soma((x) => x.meio) / total, sorte: 2 },
    { nome: 'Das 20 que menos saem', real: soma((x) => x.menos) / total, sorte: 2 },
    { nome: 'Números pares', real: soma((x) => x.pares) / total, sorte: 3 },
  ];
  const vistas = contar(viradas).filter((q) => q > 0).length;
  const proximas = [0, 1, 2, 3, 4, 5, 6]
    .map((x) => ({ x, p: chance(vistas, x) }))
    .sort((a, b) => b.p - a.p)
    .slice(0, 3);

  return (
    <>
      <Quadro titulo="A receita de cada Virada" icone={<FlaskConical size={18} className="text-emerald-600" />}>
        <label className="block text-xs font-bold text-slate-500">
          Escolha a Virada
          <select
            value={r.sorteio.numero}
            onChange={(e) => setEscolhido(Number(e.target.value))}
            className="mt-1 block w-full max-w-xs bg-white border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-slate-800"
          >
            {[...lista].reverse().map((x) => <option key={x.sorteio.numero} value={x.sorteio.numero}>{x.sorteio.nome}</option>)}
          </select>
        </label>
        <ul className="grid grid-cols-6 gap-1 max-w-xs mt-4">
          {r.sorteio.dezenas.map((n, i) => (
            <li key={n} className="text-center">
              <span className={`w-full max-w-9 aspect-square mx-auto text-sm flex items-center justify-center rounded-full font-black text-white ${CORES[r.sorteio.faixas?.[i] || 'C']}`}>{fmt(n)}</span>
              <span className="block mt-1 text-xs font-bold text-slate-500">{r.nova[i] ? 'nova' : 'já saiu'}</span>
            </li>
          ))}
        </ul>
        <div className="grid sm:grid-cols-2 gap-4 mt-4">
          <div>
            <p className="text-xs font-bold text-slate-500 mb-2">Nas Viradas anteriores</p>
            <ul className="space-y-1.5">
              <Parte n={r.jaSairam} texto="já tinham saído" cor="bg-slate-800" />
              <Parte n={r.novas} texto="nunca tinham saído" cor="bg-slate-800" />
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-500 mb-2">Nos sorteios normais até aquele dia</p>
            <ul className="space-y-1.5">
              <Parte n={r.mais} texto="das 20 que mais saíam" cor={CORES.A} />
              <Parte n={r.meio} texto="das 20 do meio" cor={CORES.B} />
              <Parte n={r.menos} texto="das 20 que menos saíam" cor={CORES.C} />
            </ul>
          </div>
        </div>
        <p className="mt-3 text-sm text-slate-600">Pares + ímpares: <strong>{r.pares} + {6 - r.pares}</strong>. Repetidas da Virada anterior: <strong>{r.repetidas}</strong>.</p>
      </Quadro>

      <Quadro titulo="Isso é padrão ou é sorte?" icone={<Scale size={18} className="text-emerald-600" />}>
        <p className="text-sm text-slate-600 mb-3">Média de dezenas por Virada, ao lado do que a sorte pura daria.</p>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 border-b border-slate-200">
              <th className="text-left font-bold py-2">Dezenas</th>
              <th className="text-right font-bold py-2 px-2">Aconteceu</th>
              <th className="text-right font-bold py-2">Sorte pura</th>
            </tr>
          </thead>
          <tbody>
            {comparacao.map((c) => (
              <tr key={c.nome} className="border-b border-slate-100">
                <td className="py-2 text-slate-700">{c.nome}</td>
                <td className="py-2 px-2 text-right font-black text-slate-800">{media(c.real)}</td>
                <td className="py-2 text-right text-slate-500">{media(c.sorte)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-500">Quanto mais perto os dois números, mais o resultado se parece com puro acaso. São só {total} Viradas, então diferenças pequenas são normais.</p>
      </Quadro>

      <Quadro titulo="E na próxima Virada?" icone={<Sparkles size={18} className="text-emerald-600" />}>
        <p className="text-sm text-slate-600 mb-3">Até hoje, {vistas} dezenas já saíram na Virada e {60 - vistas} nunca saíram. Só pela matemática, estas são as misturas mais prováveis:</p>
        <ul className="space-y-2">
          {proximas.map(({ x, p }) => (
            <li key={x} className="flex items-center justify-between gap-3 bg-slate-50 rounded-xl px-3 py-2 text-sm">
              <span className="text-slate-700"><strong>{x}</strong> que já saíram + <strong>{6 - x}</strong> {6 - x === 1 ? 'nova' : 'novas'}</span>
              <span className="font-black text-emerald-700">{Math.round(p * 100)}%</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">A mistura com mais dezenas já sorteadas é mais provável só porque elas são a maioria. Cada dezena sozinha continua com a mesma chance.</p>
      </Quadro>

      <details className="border border-slate-200 rounded-2xl p-4">
        <summary className="font-black text-slate-800 cursor-pointer"><Table2 size={18} className="inline text-emerald-600 mr-1" /> Comparar todas as Viradas</summary>
        <table className="w-full text-sm mt-3">
          <thead>
            <tr className="text-xs text-slate-500 border-b border-slate-200 align-bottom">
              <th className="text-left font-bold py-2">Ano</th>
              <th className="font-bold py-2 px-1">Já saíram + novas</th>
              <th className="font-bold py-2 px-1">Mais + meio + menos</th>
              <th className="font-bold py-2 px-1">Pares + ímpares</th>
            </tr>
          </thead>
          <tbody>
            {[...lista].reverse().map((x) => (
              <tr key={x.sorteio.numero} className="border-b border-slate-100 text-center text-slate-700">
                <th className="text-left font-black text-slate-800 py-2">{ano(x)}</th>
                <td className="py-2">{x.jaSairam} + {x.novas}</td>
                <td className="py-2">{x.mais} + {x.meio} + {x.menos}</td>
                <td className="py-2">{x.pares} + {6 - x.pares}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-slate-500">"Mais", "meio" e "menos" dividem as 60 dezenas em três grupos de 20, pela quantidade de vezes que tinham saído nos sorteios normais antes de cada Virada. No empate, a dezena menor fica na frente.</p>
      </details>
    </>
  );
};

export default AnaliseVirada;
