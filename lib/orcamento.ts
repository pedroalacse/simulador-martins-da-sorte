// Orçamento: de quantos jeitos dá para dividir um valor em jogos de vários tamanhos.
import { PriceTableEntry } from '../types';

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
