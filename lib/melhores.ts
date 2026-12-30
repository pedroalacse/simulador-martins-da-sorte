// Escolhe, dentro de um desdobramento, os jogos que mais combinam com as estatísticas da Mega da Virada.
import { chance } from './analiseVirada';
import { Dezena } from './montador';
import { combinacoes, jogoNumero } from './desdobrar';

export interface Melhor {
  indice: number;  // número do jogo no desdobramento completo
  nota: number;    // 0 a 100
  vezes: number;   // soma de quantas vezes as dezenas saíram na Virada
  novas: number;   // dezenas que nunca saíram na Virada
  pares: number;
}

// Metade da nota: quanto as dezenas já saíram na Virada. A outra metade: a mistura de
// dezenas novas e já sorteadas (1/4) e de pares e ímpares (1/4), comparadas com a mais provável.
export function melhoresJogos(marcadas: number[], tamanho: number, quantos: number, tabela: Dezena[]): Melhor[] {
  const total = combinacoes(marcadas.length, tamanho);
  const alvo = Math.min(quantos, total);
  if (alvo < 1) return [];
  const virada = (n: number) => tabela[n - 1].virada;
  const vistas = tabela.filter((d) => d.virada > 0).length;
  const relativa = (grupo: number) => {
    const c = Array.from({ length: tamanho + 1 }, (_, x) => chance(grupo, x, tamanho));
    const maior = Math.max(...c);
    return c.map((v) => v / maior);
  };
  const notaMistura = relativa(60 - vistas);
  const notaPares = relativa(30);
  const maiorSoma = marcadas.map(virada).sort((a, b) => b - a).slice(0, tamanho).reduce((a, b) => a + b, 0) || 1;

  const todos: Melhor[] = Array.from({ length: total }, (_, indice) => {
    let vezes = 0, novas = 0, pares = 0;
    for (const n of jogoNumero(marcadas, tamanho, indice)) {
      const v = virada(n);
      vezes += v;
      if (v === 0) novas++;
      if (n % 2 === 0) pares++;
    }
    return { indice, vezes, novas, pares, nota: 50 * (vezes / maiorSoma) + 25 * notaMistura[novas] + 25 * notaPares[pares] };
  });
  const ordem = (a: Melhor, b: Melhor) => b.nota - a.nota || a.indice - b.indice;
  todos.sort(ordem);

  // Se alguma dezena marcada ficou de fora, troca um jogo por outro que tenha essa dezena
  const escolhidos = todos.slice(0, alvo);
  const dezenasDe = (m: Melhor) => jogoNumero(marcadas, tamanho, m.indice);
  const usos = new Map<number, number>(marcadas.map((n) => [n, 0]));
  const somar = (m: Melhor, q: number) => dezenasDe(m).forEach((n) => usos.set(n, usos.get(n)! + q));
  escolhidos.forEach((m) => somar(m, 1));
  for (;;) {
    const faltam = new Set(marcadas.filter((n) => !usos.get(n)));
    if (!faltam.size) break;
    // entra o jogo que traz mais dezenas que faltam; no empate, o de maior nota
    let entra = todos[0];
    let traz = 0;
    for (const m of todos) {
      const q = dezenasDe(m).filter((n) => faltam.has(n)).length;
      if (q > traz) { entra = m; traz = q; }
    }
    const novo = new Set(dezenasDe(entra));
    // sai o de menor nota entre os que deixam menos dezenas de fora
    let sai = -1;
    let perde = traz; // só troca se ganhar dezenas
    for (let i = escolhidos.length - 1; i >= 0; i--) {
      const q = dezenasDe(escolhidos[i]).filter((n) => usos.get(n) === 1 && !novo.has(n)).length;
      if (q < perde) { sai = i; perde = q; }
    }
    if (sai < 0) break;
    somar(escolhidos[sai], -1);
    somar(entra, 1);
    escolhidos[sai] = entra;
  }
  return escolhidos.sort(ordem);
}
