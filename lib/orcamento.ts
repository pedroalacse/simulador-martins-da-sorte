// Orçamento: de quantos jeitos dá para dividir um valor em jogos de vários tamanhos.
import { PriceTableEntry } from '../types';
import { combinacoes, jogoNumero } from './desdobrar';

export interface Parte { numbers: number; price: number; quantos: number }
export interface Combinacao {
  partes: Parte[]; // do jogo maior para o menor
  jogos: number;
  custo: number;
  sobra: number;
}

// contas em centavos, para não errar em R$ 3,50
const cent = (v: number) => Math.round(v * 100);

export function montar(valor: number, partes: Parte[]): Combinacao {
  const usadas = partes.filter((p) => p.quantos > 0).sort((a, b) => b.numbers - a.numbers);
  const custo = usadas.reduce((s, p) => s + cent(p.price) * p.quantos, 0);
  return { partes: usadas, jogos: usadas.reduce((s, p) => s + p.quantos, 0), custo: custo / 100, sobra: (cent(valor) - custo) / 100 };
}

/** Só um tamanho de jogo por vez */
export const umTamanho = (valor: number, precos: PriceTableEntry[]): Combinacao[] =>
  precos.map((p) => montar(valor, [{ ...p, quantos: Math.floor(cent(valor) / cent(p.price)) }])).filter((c) => c.jogos > 0);

/** Começa com `quantos` jogos do tamanho `i` e usa o troco nos tamanhos menores, do maior para o menor */
function comTroco(valor: number, precos: PriceTableEntry[], i: number, quantos: number): Combinacao {
  let resto = cent(valor);
  const partes: Parte[] = [];
  for (let j = i; j >= 0; j--) {
    const p = precos[j]!;
    const q = j === i ? quantos : Math.floor(resto / cent(p.price));
    resto -= q * cent(p.price);
    partes.push({ ...p, quantos: q });
  }
  return montar(valor, partes);
}

/** Primeiro o máximo de cada tamanho; depois as misturas do meio, alternando os tamanhos */
export function combinar(valor: number, precos: PriceTableEntry[], limite = 60): Combinacao[] {
  const maximos = precos.map((p) => Math.floor(cent(valor) / cent(p.price)));
  const lista: Combinacao[] = [];
  maximos.forEach((q, i) => { if (q > 0) lista.push(comTroco(valor, precos, i, q)); });
  for (let menos = 1; lista.length < limite; menos++) {
    const antes = lista.length;
    // no menor tamanho, jogar menos só deixaria troco parado
    maximos.forEach((q, i) => { if (i > 0 && q - menos > 0 && lista.length < limite) lista.push(comTroco(valor, precos, i, q - menos)); });
    if (lista.length === antes) break;
  }
  return lista;
}

/** Sorteia os jogos de uma combinação, sem repetir nenhum */
export function sortear(c: Combinacao, max: number): { numbers: number[]; price: number }[] {
  const vistos = new Set<string>();
  const jogos: { numbers: number[]; price: number }[] = [];
  c.partes.forEach((p) => {
    for (let feitos = 0; feitos < p.quantos;) {
      const escolhidas = new Set<number>();
      while (escolhidas.size < p.numbers) escolhidas.add(1 + Math.floor(Math.random() * max));
      const numbers = [...escolhidas].sort((a, b) => a - b);
      const chave = numbers.join();
      if (vistos.has(chave)) continue;
      vistos.add(chave);
      jogos.push({ numbers, price: p.price });
      feitos++;
    }
  });
  return jogos;
}

/** Quantas dezenas a pessoa precisa marcar para caberem todos os jogos, sem nenhum igual */
export function minimoDezenas(c: Combinacao, max: number): number {
  let n = Math.max(0, ...c.partes.map((p) => p.numbers));
  while (n < max && c.partes.some((p) => combinacoes(n, p.numbers) < p.quantos)) n++;
  return n;
}

const CANDIDATOS = 200;

/**
 * Monta os jogos só com as dezenas marcadas. Entre vários sorteados, fica sempre o menos parecido com os que já entraram.
 * Com `notas` (0 a 100, pelas estatísticas), prefere os de nota maior, mas sem trocar isso por jogos quase iguais.
 */
export function montarCom(c: Combinacao, dezenas: number[], notas?: (tamanho: number) => (jogo: number[]) => number): { numbers: number[]; price: number }[] {
  const jogos: { numbers: number[]; price: number }[] = [];
  const prontos: Set<number>[] = [];
  const vistos = new Set<string>();
  const usos = new Map<number, number>();
  const embaralhar = <T,>(l: T[], q: number): T[] => {
    for (let i = 0; i < q; i++) {
      const j = i + Math.floor(Math.random() * (l.length - i));
      [l[i], l[j]] = [l[j]!, l[i]!];
    }
    return l.slice(0, q);
  };
  c.partes.forEach((p) => {
    const daNota = notas?.(p.numbers);
    const total = combinacoes(dezenas.length, p.numbers);
    const todos = total <= 3000 ? Array.from({ length: total }, (_, i) => jogoNumero(dezenas, p.numbers, i)) : null;
    for (let feitos = 0; feitos < p.quantos; feitos++) {
      const livres = todos?.filter((j) => !vistos.has(j.join()));
      const candidatos = livres
        ? embaralhar(livres, Math.min(CANDIDATOS, livres.length))
        : Array.from({ length: CANDIDATOS }, () => embaralhar([...dezenas], p.numbers).sort((a, b) => a - b)).filter((j) => !vistos.has(j.join()));
      let melhor: number[] | undefined;
      let menor = Infinity;
      for (const j of candidatos) {
        let nota = daNota ? -daNota(j) / 2 : 0; // aqui, quanto menor, melhor
        for (const n of j) { const u = usos.get(n) ?? 0; nota += u ? u * 0.01 : -3; }
        for (const pronto of prontos) {
          let iguais = 0;
          for (const n of j) if (pronto.has(n)) iguais++;
          const faltam = j.length - iguais; // o jogo novo nunca é maior que os prontos
          if (faltam < 3) nota += [1000, 30, 1][faltam]!;
          if (nota >= menor) break;
        }
        if (nota < menor) { menor = nota; melhor = j; }
      }
      if (!melhor) return;
      vistos.add(melhor.join());
      prontos.push(new Set(melhor));
      melhor.forEach((n) => usos.set(n, (usos.get(n) ?? 0) + 1));
      jogos.push({ numbers: melhor, price: p.price });
    }
  });
  return jogos;
}

/** Jogos menores que ficaram inteiros dentro de um maior: não acrescentam chance de prêmio principal */
export const dentroDeOutro = (jogos: { numbers: number[] }[]): number =>
  jogos.filter((a) => jogos.some((b) => b.numbers.length > a.numbers.length && a.numbers.every((n) => b.numbers.includes(n)))).length;
