// Estatísticas de todas as loterias menos a Mega-Sena (que tem as próprias, em estatisticas.ts).
// A contagem até a última base fica em basesLoterias.ts; os sorteios mais novos vêm da API da Caixa e são somados aqui.
import { buscar, Sorteio } from './resultados';
import { LotteryType } from '../types';
import { LOTTERY_CONFIGS } from '../constants';
import { BASES } from './basesLoterias';
import { Formato, Perfil, formatoVazio, somarFormato } from './perfil';

export type TipoComBase = Exclude<LotteryType, 'MEGA_SENA'>;

/** Quantas dezenas saem em cada sorteio. Na Timemania o jogo tem 10, mas são sorteadas 7. */
export const sorteadas = (tipo: TipoComBase) => (tipo === 'TIMEMANIA' ? 7 : LOTTERY_CONFIGS[tipo].minNumbers);

export interface Resumo extends Formato {
  inicio: string;       // data do concurso 1
  ate: number;          // último concurso somado
  dataAte: string;
  sorteios: number;     // na Dupla Sena, cada concurso tem 2
  contagem: number[];   // posição 0 = dezena 01
  visto: number[];      // último concurso em que a dezena saiu (0 = nunca)
  pares: number[];      // posição = quantas dezenas pares saíram no sorteio
  repetidas: number[];  // posição = quantas dezenas vieram do concurso anterior
  ultimas: number[][];  // dezenas do último concurso (2 listas na Dupla Sena)
  trevos: number[];
  meses: number[];
}

export type Concurso = Pick<Sorteio, 'numero' | 'data' | 'dezenas' | 'dezenas2' | 'trevos' | 'mes'>;

export const vazio = (tipo: TipoComBase): Resumo => {
  const c = LOTTERY_CONFIGS[tipo];
  const zeros = (n: number) => Array(n).fill(0);
  return {
    inicio: '', ate: 0, dataAte: '', sorteios: 0, contagem: zeros(c.rangeMax), visto: zeros(c.rangeMax),
    pares: zeros(sorteadas(tipo) + 1), repetidas: zeros(sorteadas(tipo) + 1), ultimas: [],
    trevos: tipo === 'MAIS_MILIONARIA' ? zeros(6) : [], meses: tipo === 'DIA_DE_SORTE' ? zeros(12) : [],
    ...formatoVazio(c.rangeMax, sorteadas(tipo)),
  };
};

const certas = (l: number[] | undefined, quantas: number, max: number) =>
  !!l && l.length === quantas && new Set(l).size === quantas && l.every((n) => n >= 1 && n <= max);

/** Soma os concursos em sequência. Para no primeiro que faltar ou vier errado, para nunca mostrar contagem furada. */
export function somarConcursos(tipo: TipoComBase, base: Resumo, novos: Concurso[]): Resumo {
  const c = LOTTERY_CONFIGS[tipo];
  const r: Resumo = JSON.parse(JSON.stringify(base));
  for (const s of [...novos].sort((a, b) => a.numero - b.numero)) {
    if (s.numero <= r.ate) continue;
    const listas = tipo === 'DUPLA_SENA' ? [s.dezenas, s.dezenas2] : [s.dezenas];
    const ok = s.numero === r.ate + 1
      && listas.every((l) => certas(l, sorteadas(tipo), c.rangeMax))
      && (tipo !== 'MAIS_MILIONARIA' || certas(s.trevos, 2, 6))
      && (tipo !== 'DIA_DE_SORTE' || (!!s.mes && s.mes <= 12));
    if (!ok) break;
    (listas as number[][]).forEach((l, i) => {
      l.forEach((n) => { r.contagem[n - 1]++; r.visto[n - 1] = s.numero; });
      r.pares[l.filter((n) => n % 2 === 0).length]++;
      if (r.ultimas[i]) r.repetidas[l.filter((n) => r.ultimas[i].includes(n)).length]++;
      somarFormato(r, l, c.rangeMax);
      r.sorteios++;
    });
    r.ultimas = listas as number[][];
    if (r.trevos.length) s.trevos!.forEach((t) => { r.trevos[t - 1]++; });
    if (r.meses.length) r.meses[s.mes! - 1]++;
    if (!r.inicio) r.inicio = s.data;
    r.ate = s.numero;
    r.dataAte = s.data;
  }
  return r;
}

export const perfilDoResumo = (r: Resumo): Perfil => ({ ...r, atraso: r.visto.map((v) => r.ate - v), ultima: r.ultimas[0] ?? [] });

const MAX_NOVOS = 200; // por visita; o que faltar continua na próxima
const EM_PARALELO = 5;
const chave = (tipo: TipoComBase) => `novos_${tipo.toLowerCase()}`;

function lerCache(tipo: TipoComBase): Concurso[] {
  try {
    const l = JSON.parse(localStorage.getItem(chave(tipo)) || '[]');
    return Array.isArray(l) ? l.filter((s) => s?.numero > BASES[tipo].ate && Array.isArray(s.dezenas) && typeof s.data === 'string') : [];
  } catch { return []; }
}

export const resumoSalvo = (tipo: TipoComBase) => somarConcursos(tipo, BASES[tipo], lerCache(tipo));

export async function atualizarResumo(tipo: TipoComBase): Promise<Resumo> {
  const base = BASES[tipo].ate;
  const ultimo = await buscar(tipo);
  const novos = new Map(lerCache(tipo).map((s) => [s.numero, s] as const));
  if (ultimo.numero > base) novos.set(ultimo.numero, ultimo);
  const faltam: number[] = [];
  for (let n = base + 1; n < ultimo.numero && faltam.length < MAX_NOVOS; n++) if (!novos.has(n)) faltam.push(n);
  for (let i = 0; i < faltam.length; i += EM_PARALELO) {
    const r = await Promise.allSettled(faltam.slice(i, i + EM_PARALELO).map((n) => buscar(tipo, n)));
    r.forEach((x) => { if (x.status === 'fulfilled') novos.set(x.value.numero, x.value); });
    if (r.some((x) => x.status === 'rejected')) break;
  }
  const lista = [...novos.values()].map(({ numero, data, dezenas, dezenas2, trevos, mes }) => ({ numero, data, dezenas, dezenas2, trevos, mes }));
  // concurso que veio incompleto da Caixa não fica guardado: é buscado de novo na próxima visita
  const r = somarConcursos(tipo, BASES[tipo], lista);
  try { localStorage.setItem(chave(tipo), JSON.stringify(lista.filter((s) => s.numero !== r.ate + 1))); } catch { /* sem espaço: só não guarda */ }
  return r;
}
