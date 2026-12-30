import React from 'react';
import { Ban, Clock, Lightbulb, TrendingDown, TrendingUp } from 'lucide-react';
import { Frase, Perfil, destaques, frases } from '../lib/perfil';
import BotoesPdf from './BotoesPdf';

const dois = (n: number) => String(n).padStart(2, '0');

const Grupo: React.FC<{ titulo: string; icone: React.ReactNode; itens: { n: number; q?: number }[]; cor: string; nota?: string }> = ({ titulo, icone, itens, cor, nota }) => (
  <div>
    <h4 className="flex items-center gap-1.5 text-sm font-black text-slate-800">{icone} {titulo}</h4>
    {nota && <p className="text-xs text-slate-500">{nota}</p>}
    <ul className="mt-2 flex flex-wrap gap-x-1.5 gap-y-2">
      {itens.map(({ n, q }) => (
        <li key={n} className="w-9 text-center">
          <span className={`w-8 h-8 mx-auto flex items-center justify-center rounded-full text-sm font-black text-white ${cor}`}>{dois(n)}</span>
          {q !== undefined && <span className="block text-xs text-slate-600">{q}</span>}
        </li>
      ))}
    </ul>
  </div>
);

interface Props {
  nome: string;
  perfil: Perfil;
  nomes?: string;     // como chamar os sorteios: "concursos" ou "edições"
  extras?: Frase[];   // curiosidades só desta loteria
  pdf: () => Blob;
  arquivo: string;
}

/** Resumo curto de uma loteria, para olhar antes de criar um jogo. */
const ResumoLoteria: React.FC<Props> = ({ nome, perfil, nomes = 'concursos', extras = [], pdf, arquivo }) => {
  const d = destaques(perfil);
  return (
    <section className="border-2 border-emerald-600 rounded-2xl p-4 bg-white">
      <h3 className="flex items-center gap-2 font-black text-slate-800"><Lightbulb size={18} className="flex-shrink-0 text-emerald-600" /> Resumo para montar o seu jogo: {nome}</h3>
      <div className="mt-4 grid md:grid-cols-3 gap-5">
        <Grupo titulo="Saem mais" icone={<TrendingUp size={16} className="text-emerald-600" />} itens={d.mais} cor="bg-emerald-600" nota="Embaixo, quantas vezes já saiu." />
        {d.nunca.length > 0
          ? <Grupo titulo="Nunca saíram" icone={<Ban size={16} className="text-slate-500" />} itens={d.nunca.map((n) => ({ n }))} cor="bg-slate-500" nota={`Em ${perfil.sorteios} ${nomes}.`} />
          : <Grupo titulo="Saem menos" icone={<TrendingDown size={16} className="text-slate-500" />} itens={d.menos} cor="bg-slate-500" nota="Todas já saíram alguma vez." />}
        <Grupo titulo="Há mais tempo sem sair" icone={<Clock size={16} className="text-amber-700" />} itens={d.atrasadas} cor="bg-amber-700" nota={`Embaixo, há quantos ${nomes === 'concursos' ? 'concursos' : 'anos'}.`} />
      </div>
      <dl className="mt-5 grid md:grid-cols-2 gap-2">
        {[...frases(perfil, nomes), ...extras].map((f) => (
          <div key={f.titulo} className="bg-slate-50 rounded-xl px-3 py-2">
            <dt className="text-sm font-black text-slate-800">{f.titulo}</dt>
            <dd className="text-sm text-slate-600">{f.texto}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 mb-3 text-xs text-slate-500">São curiosidades do passado. Cada sorteio começa do zero, e seguir estes números não aumenta a chance de ganhar.</p>
      <BotoesPdf criar={pdf} nome={arquivo} titulo={`Resumo: ${nome}`} />
    </section>
  );
};

export default ResumoLoteria;
