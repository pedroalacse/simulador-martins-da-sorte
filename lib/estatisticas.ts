// Estatísticas da Mega-Sena: contagem pronta até o concurso BASE_ATE.
// Os sorteios mais novos são buscados na API da Caixa quando a tela abre e somados a esta base.
import { buscar, Sorteio } from './resultados';
import { Perfil, somarNoPerfil } from './perfil';
import { PERFIL_NORMAL } from './baseMega';

export interface SorteioEspecial {
  numero: number;
  data: string;
  nome: string;
  dezenas: number[];
  faixas?: string; // só na Virada: grupo de cada dezena nos sorteios normais antes dela (ver faixasDe). As antigas vêm de api/analise, com senha
}
export interface Estatisticas {
  ate: number;
  dataAte: string;
  totalNormais: number;
  normais: number[]; // posição 0 = dezena 01
  perfil: Perfil;    // só dos sorteios normais
  virada: SorteioEspecial[];
  especiais: SorteioEspecial[];
}

const BASE_ATE = 3099;
const BASE_DATA = '15/12/2026';
const TOTAL_NORMAIS = 3081;
const NORMAIS = [
  300, 307, 281, 326, 333, 316, 289, 304, 297, 360,
  324, 284, 315, 306, 275, 321, 328, 293, 297, 297,
  260, 279, 325, 308, 305, 250, 333, 323, 304, 330,
  286, 324, 327, 323, 324, 314, 334, 329, 299, 294,
  313, 325, 328, 327, 298, 320, 294, 289, 312, 299,
  310, 308, 350, 319, 264, 317, 294, 300, 295, 300,
];
const VIRADA: SorteioEspecial[] = [
  { numero: 1140, data: '31/12/2009', nome: 'Virada 2009', dezenas: [10, 27, 40, 46, 49, 58] },
  { numero: 1245, data: '31/12/2010', nome: 'Virada 2010', dezenas: [2, 10, 34, 37, 43, 50] },
  { numero: 1350, data: '31/12/2011', nome: 'Virada 2011', dezenas: [3, 4, 29, 36, 45, 55] },
  { numero: 1455, data: '31/12/2012', nome: 'Virada 2012', dezenas: [14, 32, 33, 36, 41, 52] },
  { numero: 1560, data: '31/12/2013', nome: 'Virada 2013', dezenas: [20, 30, 36, 38, 47, 53] },
  { numero: 1665, data: '31/12/2014', nome: 'Virada 2014', dezenas: [1, 5, 11, 16, 20, 56] },
  { numero: 1775, data: '31/12/2015', nome: 'Virada 2015', dezenas: [2, 18, 31, 42, 51, 56] },
  { numero: 1890, data: '31/12/2016', nome: 'Virada 2016', dezenas: [5, 11, 22, 24, 51, 53] },
  { numero: 2000, data: '31/12/2017', nome: 'Virada 2017', dezenas: [3, 6, 10, 17, 34, 37] },
  { numero: 2110, data: '31/12/2018', nome: 'Virada 2018', dezenas: [5, 10, 12, 18, 25, 33] },
  { numero: 2220, data: '31/12/2019', nome: 'Virada 2019', dezenas: [3, 35, 38, 40, 57, 58] },
  { numero: 2330, data: '31/12/2020', nome: 'Virada 2020', dezenas: [17, 20, 22, 35, 41, 42] },
  { numero: 2440, data: '31/12/2021', nome: 'Virada 2021', dezenas: [12, 15, 23, 32, 33, 46] },
  { numero: 2550, data: '31/12/2022', nome: 'Virada 2022', dezenas: [4, 5, 10, 34, 58, 59] },
  { numero: 2670, data: '31/12/2023', nome: 'Virada 2023', dezenas: [21, 24, 33, 41, 48, 56] },
  { numero: 2810, data: '31/12/2024', nome: 'Virada 2024', dezenas: [1, 17, 19, 29, 50, 57] },
  { numero: 2955, data: '01/01/2026', nome: 'Virada 2025', dezenas: [9, 13, 21, 32, 33, 59] },
];
const ESPECIAIS: SorteioEspecial[] = [
  { numero: 3010, data: '24/05/2026', nome: 'Mega-Sena 30 anos', dezenas: [3, 30, 33, 35, 45, 47] },
];

const CACHE = 'mega_sorteios_novos';
const MAX_NOVOS = 200; // mais de um ano de sorteios; acima disso a base precisa ser refeita
const EM_PARALELO = 5;

// Mega da Virada: concurso especial na passada do ano (o de 2025 foi sorteado em 01/01/2026)
const anoDaVirada = (data: string): number | null => {
  const [dia, mes, ano] = data.split('/').map(Number);
  if (mes === 12 && dia >= 30) return ano;
  if (mes === 1 && dia <= 2) return ano - 1;
  return null;
};

export function contar(sorteios: { dezenas: number[] }[]): number[] {
  const c = Array(60).fill(0);
  sorteios.forEach((s) => s.dezenas.forEach((n) => { c[n - 1]++; }));
  return c;
}

// A = entre as 20 que mais saíram, B = as 20 do meio, C = as 20 que menos saíram (empate: a menor na frente)
export function faixasDe(dezenas: number[], normais: number[]): string {
  const ordem = normais.map((q, i) => ({ n: i + 1, q })).sort((a, b) => b.q - a.q || a.n - b.n).map((x) => x.n);
  return dezenas.map((n) => 'ABC'[Math.floor(ordem.indexOf(n) / 20)]).join('');
}

export function somar(novos: Sorteio[]): Estatisticas {
  const e: Estatisticas = {
    ate: BASE_ATE, dataAte: BASE_DATA, totalNormais: TOTAL_NORMAIS,
    normais: [...NORMAIS], perfil: { ...JSON.parse(JSON.stringify(PERFIL_NORMAL)), sorteios: TOTAL_NORMAIS, contagem: [...NORMAIS] }, virada: [...VIRADA], especiais: [...ESPECIAIS],
  };
  [...novos].sort((a, b) => a.numero - b.numero).forEach((s) => {
    // só soma em sequência e com as 6 dezenas certas, para nunca mostrar contagem furada
    if (s.numero !== e.ate + 1 || s.dezenas.length !== 6 || s.dezenas.some((n) => !(n >= 1 && n <= 60))) return;
    const virada = s.especial ? anoDaVirada(s.data) : null;
    const item = { numero: s.numero, data: s.data, dezenas: s.dezenas };
    if (virada) e.virada.push({ ...item, nome: `Virada ${virada}`, faixas: faixasDe(s.dezenas, e.normais) });
    else if (s.especial) e.especiais.push({ ...item, nome: 'Mega-Sena especial' });
    else { s.dezenas.forEach((n) => { e.normais[n - 1]++; }); e.totalNormais++; somarNoPerfil(e.perfil, s.dezenas); }
    e.ate = s.numero;
    e.dataAte = s.data;
  });
  return e;
}

function lerCache(): Sorteio[] {
  try {
    const l = JSON.parse(localStorage.getItem(CACHE) || '[]');
    return Array.isArray(l) ? l.filter((s) => s?.numero > BASE_ATE && Array.isArray(s.dezenas) && typeof s.data === 'string') : [];
  } catch { return []; }
}

export const estatisticasSalvas = () => somar(lerCache());

// Busca na Caixa os concursos que ainda não estão na base nem guardados no aparelho
export async function atualizarEstatisticas(): Promise<Estatisticas> {
  const ultimo = await buscar('MEGA_SENA');
  const novos = new Map(lerCache().map((s) => [s.numero, s] as const));
  if (ultimo.numero > BASE_ATE && ultimo.dezenas.length === 6) novos.set(ultimo.numero, ultimo);
  const faltam: number[] = [];
  for (let n = BASE_ATE + 1; n < ultimo.numero && faltam.length < MAX_NOVOS; n++) if (!novos.has(n)) faltam.push(n);
  for (let i = 0; i < faltam.length; i += EM_PARALELO) {
    const r = await Promise.allSettled(faltam.slice(i, i + EM_PARALELO).map((n) => buscar('MEGA_SENA', n)));
    r.forEach((x) => { if (x.status === 'fulfilled') novos.set(x.value.numero, x.value); });
    if (r.some((x) => x.status === 'rejected')) break; // Caixa instável: continua na próxima visita
  }
  const lista = [...novos.values()];
  try { localStorage.setItem(CACHE, JSON.stringify(lista)); } catch { /* sem espaço: só não guarda */ }
  return somar(lista);
}
