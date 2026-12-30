import React from 'react';

// Escolhas de quais dezenas ver e em que ordem, usadas nas Estatísticas e no volante do desdobramento
export type Filtro = 'todas' | 'pares' | 'impares';
export type Ordem = 'numero' | 'mais' | 'menos';
export const FILTROS: { id: Filtro; nome: string }[] = [
  { id: 'todas', nome: 'Todas' },
  { id: 'pares', nome: 'Pares' },
  { id: 'impares', nome: 'Ímpares' },
];
export const ORDENS: { id: Ordem; nome: string }[] = [
  { id: 'numero', nome: 'Número' },
  { id: 'mais', nome: 'Saíram mais' },
  { id: 'menos', nome: 'Saíram menos' },
];

export const Escolha: React.FC<{ titulo: string; opcoes: { id: string; nome: string }[]; valor: string; mudar: (id: any) => void }> = ({ titulo, opcoes, valor, mudar }) => (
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

// Empate na quantidade: a dezena menor vem primeiro
export const ordenarDezenas = (contagem: number[], filtro: Filtro, ordem: Ordem) => contagem
  .map((q, i) => ({ n: i + 1, q }))
  .filter(({ n }) => filtro === 'todas' || (n % 2 === 0) === (filtro === 'pares'))
  .sort((a, b) => (ordem === 'mais' ? b.q - a.q : ordem === 'menos' ? a.q - b.q : 0) || a.n - b.n);
