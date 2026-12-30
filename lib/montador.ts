// Monta um jogo da Mega-Sena (6 a 20 dezenas) a partir dos tipos que a pessoa escolheu nas estatísticas.
import { SorteioEspecial, contar, faixasDe } from './estatisticas';
import { chance } from './analiseVirada';

export type Tipo = 'virada_mais' | 'virada_nunca' | 'normal_mais' | 'normal_menos';
export type Paridade = 'tanto' | 'par' | 'impar';
export type Pedido = { minha: number } | { tipo: Tipo; paridade: Paridade };
export interface Dezena { n: number; virada: number; normais: number; faixa: string }
export interface Escolhida extends Dezena { pedido: Pedido | null } // null = o simulador completou

export const TIPOS: { id: Tipo; nome: string }[] = [
  { id: 'virada_mais', nome: 'Saiu mais na Virada' },
  { id: 'virada_nunca', nome: 'Nunca saiu na Virada' },
  { id: 'normal_mais', nome: 'Saiu mais na Mega normal' },
  { id: 'normal_menos', nome: 'Saiu menos na Mega normal' },
];
const MINIMO_VIRADA = 3; // mesma linha de corte do quadro "Mais repetidas"
const TENTATIVAS = 300;

export function tabela(viradas: SorteioEspecial[], normais: number[]): Dezena[] {
  const virada = contar(viradas);
  const faixas = faixasDe(normais.map((_, i) => i + 1), normais);
  return normais.map((q, i) => ({ n: i + 1, virada: virada[i], normais: q, faixa: faixas[i] }));
}

export function serve(d: Dezena, p: Pedido): boolean {
  if ('minha' in p) return d.n === p.minha;
  if (p.paridade !== 'tanto' && (d.n % 2 === 0) !== (p.paridade === 'par')) return false;
  if (p.tipo === 'virada_mais') return d.virada >= MINIMO_VIRADA;
  if (p.tipo === 'virada_nunca') return d.virada === 0;
  return d.faixa === (p.tipo === 'normal_mais' ? 'A' : 'C');
}

function embaralhar<T>(l: T[]): T[] {
  const a = [...l];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Uma dezena diferente para cada pedido; null se não existir combinação possível
export function atender(dezenas: Dezena[], pedidos: Pedido[]): Escolhida[] | null {
  const opcoes = pedidos
    .map((pedido) => ({ pedido, lista: embaralhar(dezenas.filter((d) => serve(d, pedido))) }))
    .sort((a, b) => a.lista.length - b.lista.length);
  const dono = new Map<number, number>(); // dezena -> pedido
  const encaixar = (i: number, vistas: Set<number>): boolean => opcoes[i].lista.some(({ n }) => {
    if (vistas.has(n)) return false;
    vistas.add(n);
    const outro = dono.get(n);
    if (outro !== undefined && !encaixar(outro, vistas)) return false;
    dono.set(n, i);
    return true;
  });
  if (!opcoes.every((_, i) => encaixar(i, new Set()))) return null;
  return [...dono].map(([n, i]) => ({ ...dezenas[n - 1], pedido: opcoes[i].pedido }));
}

// Completa ao acaso, várias vezes, e fica com a que mais se parece com a mistura mais provável:
// novas/já sorteadas na Virada, um terço de cada grupo da Mega normal e metade pares
export function montar(dezenas: Dezena[], pedidos: Pedido[], total: number): Escolhida[] | null {
  const fixas = atender(dezenas, pedidos);
  if (!fixas) return null;
  const vistas = dezenas.filter((d) => d.virada > 0).length;
  const jaSairam = Array.from({ length: total + 1 }, (_, x) => x)
    .reduce((m, x) => (chance(vistas, x, total) > chance(vistas, m, total) ? x : m), 0);
  const conta = (l: Dezena[], f: (d: Dezena) => boolean) => l.filter(f).length;
  const distancia = (l: Dezena[]) =>
    2 * Math.abs(conta(l, (d) => d.virada > 0) - jaSairam)
    + ['A', 'B', 'C'].reduce((t, f) => t + Math.abs(conta(l, (d) => d.faixa === f) - total / 3), 0)
    + Math.abs(conta(l, (d) => d.n % 2 === 0) - total / 2);
  const livres = dezenas.filter((d) => !fixas.some((f) => f.n === d.n));
  let melhor: Escolhida[] = fixas;
  let menor = Infinity;
  for (let i = 0; i < TENTATIVAS; i++) {
    const jogo = [...fixas, ...embaralhar(livres).slice(0, total - fixas.length).map((d) => ({ ...d, pedido: null }))];
    const dist = distancia(jogo);
    if (dist < menor) { menor = dist; melhor = jogo; }
  }
  return melhor.sort((a, b) => a.n - b.n);
}
