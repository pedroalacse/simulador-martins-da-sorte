// Escolhe, dentro de um desdobramento, os jogos que mais combinam com as estatísticas
// da loteria. Na Mega-Sena dá para usar as da Mega da Virada ou as dos sorteios normais.
import { Dezena } from './montador';
import { combinacoes, jogoNumero } from './desdobrar';

/** Tabela das loterias que só têm uma contagem (todas menos a Mega-Sena). */
export function tabelaSimples(contagem: number[]): Dezena[] {
  const ordem = contagem.map((q, i) => ({ n: i + 1, q })).sort((a, b) => b.q - a.q || a.n - b.n).map((x) => x.n);
  return contagem.map((q, i) => ({ n: i + 1, virada: 0, normais: q, faixa: 'ABC'[Math.floor((ordem.indexOf(i + 1) * 3) / contagem.length)] }));
}

export type Base = 'virada' | 'normal';

export interface Melhor {
  indice: number;  // número do jogo no desdobramento completo
  nota: number;    // 0 a 100
  vezes: number;   // soma de quantas vezes as dezenas saíram nos sorteios da base
  novas: number;   // dezenas que nunca saíram na Virada
  pares: number;
  faixas: [number, number, number]; // do terço das dezenas que mais saem, do meio e do terço que menos sai
}

// Metade da nota: quanto as dezenas já saíram. A outra metade: a mistura das dezenas (1/4) e a de
// pares e ímpares (1/4), comparadas com a mais provável. Na Virada, a mistura é de novas e já
// sorteadas; nos sorteios normais, das que mais saem, do meio e das que menos saem.
export function melhoresJogos(marcadas: number[], tamanho: number, quantos: number, tabela: Dezena[], base: Base = 'virada'): Melhor[] {
  const total = combinacoes(marcadas.length, tamanho);
  const alvo = Math.min(quantos, total);
  if (alvo < 1) return [];
  const saidas = (n: number) => (base === 'virada' ? tabela[n - 1].virada : tabela[n - 1].normais);
  const vistas = tabela.filter((d) => d.virada > 0).length;
  const relativa = (grupo: number) => {
    const c = Array.from({ length: tamanho + 1 }, (_, x) => combinacoes(grupo, x) * combinacoes(tabela.length - grupo, tamanho - x));
    const maior = Math.max(...c);
    return c.map((v) => v / maior);
  };
  const notaMistura = relativa(tabela.length - vistas);
  const notaPares = relativa(Math.floor(tabela.length / 2));
  const ordenadas = marcadas.map(saidas).sort((a, b) => b - a);
  const somarLista = (l: number[]) => l.reduce((a, b) => a + b, 0);
  const maiorSoma = somarLista(ordenadas.slice(0, tamanho));
  // Nos sorteios normais todas as dezenas saíram centenas de vezes: só dá para comparar a partir do jogo que menos saiu
  const menorSoma = base === 'virada' ? 0 : somarLista(ordenadas.slice(-tamanho));
  const notaVezes = (v: number) => (maiorSoma === menorSoma ? (base === 'virada' ? 0 : 1) : (v - menorSoma) / (maiorSoma - menorSoma));
  const grupos = ['A', 'B', 'C'].map((f) => tabela.filter((d) => d.faixa === f).length);
  const jeitos = (f: number[]) => f.reduce((r, x, i) => r * combinacoes(grupos[i], x), 1);
  let maisJeitos = 0;
  for (let a = 0; a <= tamanho; a++) for (let b = 0; a + b <= tamanho; b++) maisJeitos = Math.max(maisJeitos, jeitos([a, b, tamanho - a - b]));

  const todos: Melhor[] = Array.from({ length: total }, (_, indice) => {
    let vezes = 0, novas = 0, pares = 0;
    const faixas: [number, number, number] = [0, 0, 0];
    for (const n of jogoNumero(marcadas, tamanho, indice)) {
      vezes += saidas(n);
      if (tabela[n - 1].virada === 0) novas++;
      faixas['ABC'.indexOf(tabela[n - 1].faixa)]++;
      if (n % 2 === 0) pares++;
    }
    const mistura = base === 'virada' ? notaMistura[novas] : jeitos(faixas) / maisJeitos;
    return { indice, vezes, novas, pares, faixas, nota: 50 * notaVezes(vezes) + 25 * mistura + 25 * notaPares[pares] };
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
