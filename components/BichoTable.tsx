import React, { useMemo, useState } from 'react';
import { Search, Info } from 'lucide-react';

// Tabela tradicional: 25 grupos, 4 dezenas cada (grupo 25 termina no 00)
const BICHOS: { nome: string; emoji: string }[] = [
  { nome: 'Avestruz', emoji: '🪶' },
  { nome: 'Águia', emoji: '🦅' },
  { nome: 'Burro', emoji: '🫏' },
  { nome: 'Borboleta', emoji: '🦋' },
  { nome: 'Cachorro', emoji: '🐕' },
  { nome: 'Cabra', emoji: '🐐' },
  { nome: 'Carneiro', emoji: '🐏' },
  { nome: 'Camelo', emoji: '🐫' },
  { nome: 'Cobra', emoji: '🐍' },
  { nome: 'Coelho', emoji: '🐇' },
  { nome: 'Cavalo', emoji: '🐎' },
  { nome: 'Elefante', emoji: '🐘' },
  { nome: 'Galo', emoji: '🐓' },
  { nome: 'Gato', emoji: '🐈' },
  { nome: 'Jacaré', emoji: '🐊' },
  { nome: 'Leão', emoji: '🦁' },
  { nome: 'Macaco', emoji: '🐒' },
  { nome: 'Porco', emoji: '🐖' },
  { nome: 'Pavão', emoji: '🦚' },
  { nome: 'Peru', emoji: '🦃' },
  { nome: 'Touro', emoji: '🐂' },
  { nome: 'Tigre', emoji: '🐅' },
  { nome: 'Urso', emoji: '🐻' },
  { nome: 'Veado', emoji: '🦌' },
  { nome: 'Vaca', emoji: '🐄' },
];

const dezenasDoGrupo = (g: number) => [1, 2, 3, 4].map((i) => (4 * (g - 1) + i) % 100);
const fmt = (n: number) => String(n).padStart(2, '0');
// Grupo de qualquer número: vale a dezena final (00 = grupo 25)
const grupoDoNumero = (n: number) => {
  const d = n % 100;
  return d === 0 ? 25 : Math.ceil(d / 4);
};

const BichoTable: React.FC = () => {
  const [busca, setBusca] = useState('');

  const achado = useMemo(() => {
    const s = busca.trim();
    if (!s) return null;
    if (/^\d{1,4}$/.test(s)) {
      const g = grupoDoNumero(parseInt(s, 10));
      return { grupos: [g], texto: `O número ${s} termina na dezena ${fmt(parseInt(s, 10) % 100)}: grupo ${g}, ${BICHOS[g - 1].nome}.` };
    }
    const alvo = s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const grupos = BICHOS.map((b, i) => ({ i, n: b.nome.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') }))
      .filter((b) => b.n.includes(alvo))
      .map((b) => b.i + 1);
    return { grupos, texto: grupos.length ? '' : 'Nenhum bicho encontrado com esse nome.' };
  }, [busca]);

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-8 border-b border-slate-100 bg-slate-50/50 space-y-4">
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Tabela do Bicho 🐾</h2>
          <p className="text-sm text-slate-500 font-medium">Os 25 grupos tradicionais, com o bicho e as 4 dezenas de cada um.</p>
        </div>
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Digite um número (ex.: 1234) ou um bicho (ex.: leão)"
            className="w-full bg-white border border-slate-200 rounded-xl py-3 pl-10 pr-4 outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-sm"
          />
        </div>
        {achado?.texto && <p className="text-sm font-bold text-emerald-800">{achado.texto}</p>}
      </div>

      <div className="p-4 md:p-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {BICHOS.map((b, i) => {
            const g = i + 1;
            const destaque = achado?.grupos.includes(g);
            const apagado = achado && achado.grupos.length > 0 && !destaque;
            return (
              <div
                key={g}
                className={`rounded-2xl border-2 p-4 text-center transition-all ${destaque ? 'border-emerald-500 bg-emerald-50 shadow-md scale-[1.02]' : 'border-slate-100 bg-white'} ${apagado ? 'opacity-40' : ''}`}
              >
                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Grupo {fmt(g)}</span>
                <div className="text-4xl my-1" aria-hidden="true">{b.emoji}</div>
                <h3 className="font-black text-slate-800">{b.nome}</h3>
                <div className="flex justify-center gap-1 mt-2">
                  {dezenasDoGrupo(g).map((d) => (
                    <span key={d} className="w-8 h-8 flex items-center justify-center bg-slate-900 text-white font-black rounded-lg text-xs">{fmt(d)}</span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex gap-3 bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <Info className="text-amber-600 flex-shrink-0" size={20} />
          <p className="text-xs text-amber-900 leading-relaxed">
            <strong>Conteúdo cultural e informativo.</strong> Esta é a tabela tradicional da cultura popular brasileira.
            O jogo do bicho é contravenção penal no Brasil: o Marjosompe da Sorte não organiza, não recebe e não intermedia apostas.
            Para jogar de forma legal, procure as loterias oficiais da Caixa.
          </p>
        </div>
      </div>
    </div>
  );
};

export default BichoTable;
