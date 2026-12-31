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

// Limita quantos jogos podem ter as mesmas dezenas, menos uma (na Mega de 6, a mesma quina).
// Cada jogo vira um número em que cada bit é uma das dezenas marcadas.

/** Os grupos de tamanho - 1 dezenas que existem dentro do jogo. */
function gruposDe(jogo: number): number[] {
  const l: number[] = [];
  for (let resto = jogo; resto; resto &= resto - 1) l.push(jogo ^ (resto & -resto));
  return l;
}

export function mascara(marcadas: number[], jogo: number[]): number {
  return jogo.reduce((m, n) => m | (1 << marcadas.indexOf(n)), 0);
}

/** Em quantos jogos da lista aparece o grupo que mais se repete. */
export function maiorRepeticao(jogos: number[]): number {
  const usos = new Map<number, number>();
  let maior = 0;
  jogos.forEach((j) => gruposDe(j).forEach((g) => {
    const q = (usos.get(g) ?? 0) + 1;
    usos.set(g, q);
    maior = Math.max(maior, q);
  }));
  return maior;
}

/**
 * Escolhe até `alvo` jogos sem que um grupo apareça em mais de `limite` deles. `jogos` vem do melhor
 * para o pior, e a resposta são as posições nessa lista. Pode devolver menos: nem sempre cabem todos.
 */
export function limitarRepetidos(jogos: number[], nDezenas: number, limite: number, alvo: number): number[] {
  const grupos = jogos.map(gruposDe);
  const juntar = (ordem: Iterable<number>): number[] => {
    const usos = new Map<number, number>();
    const l: number[] = [];
    for (const i of ordem) {
      if (l.length >= alvo) break;
      const g = grupos[i]!;
      if (g.some((x) => (usos.get(x) ?? 0) >= limite)) continue;
      g.forEach((x) => usos.set(x, (usos.get(x) ?? 0) + 1));
      l.push(i);
    }
    return l;
  };
  const posicoes = jogos.map((_, i) => i);
  let melhor = juntar(posicoes);
  if (melhor.length >= alvo) return melhor;

  // Não coube: jogos com a mesma soma de posições (no resto da divisão) nunca dividem um grupo,
  // então começar por eles costuma encaixar mais jogos.
  const resto = jogos.map((j) => {
    let s = 0;
    for (let b = 0; b < nDezenas; b++) if (j & (1 << b)) s += b;
    return s % nDezenas;
  });
  for (let a = 0; a < nDezenas && melhor.length < alvo; a++) {
    for (let b = a; b < (limite > 1 ? nDezenas : a + 1) && melhor.length < alvo; b++) {
      const antes = posicoes.filter((i) => resto[i] === a || resto[i] === b);
      const l = juntar(new Set([...antes, ...posicoes]));
      if (l.length > melhor.length) melhor = l;
    }
  }

  // Última tentativa: põe um jogo novo, tira os que atrapalham e guarda a melhor lista que aparecer.
  // Os números "sorteados" são sempre os mesmos, para o mesmo pedido dar sempre o mesmo resultado.
  let semente = 7;
  const sorte = (n: number) => { semente = (semente * 48271) % 2147483647; return semente % n; };
  const donos = new Map<number, Set<number>>();
  const dentro = new Set<number>();
  const por = (i: number) => { dentro.add(i); grupos[i]!.forEach((g) => { if (!donos.has(g)) donos.set(g, new Set()); donos.get(g)!.add(i); }); };
  const tirar = (i: number) => { dentro.delete(i); grupos[i]!.forEach((g) => donos.get(g)!.delete(i)); };
  const atrapalham = (i: number) => {
    const s = new Set<number>();
    grupos[i]!.forEach((g) => { const d = donos.get(g); if (d && d.size >= limite) s.add([...d][sorte(d.size)]!); });
    return s;
  };
  melhor.forEach(por);
  for (let volta = 0; volta < 6000 && melhor.length < alvo; volta++) {
    let entra = -1;
    let saem = new Set<number>();
    for (let t = 0; t < 12; t++) {
      const i = sorte(jogos.length);
      if (dentro.has(i)) continue;
      const s = atrapalham(i);
      if (entra < 0 || s.size < saem.size) { entra = i; saem = s; }
      if (!s.size) break;
    }
    if (entra < 0 || (saem.size > 1 && sorte(20) > 0)) continue;
    saem.forEach(tirar);
    por(entra);
    if (dentro.size > melhor.length) melhor = [...dentro];
  }
  return melhor;
}

// Metade da nota: quanto as dezenas já saíram. A outra metade: a mistura das dezenas (1/4) e a de
// pares e ímpares (1/4), comparadas com a mais provável. Na Virada, a mistura é de novas e já
// sorteadas; nos sorteios normais, das que mais saem, do meio e das que menos saem.
export function avaliador(marcadas: number[], tamanho: number, tabela: Dezena[], base: Base): (jogo: number[]) => Omit<Melhor, 'indice'> {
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

  return (jogo) => {
    let vezes = 0, novas = 0, pares = 0;
    const faixas: [number, number, number] = [0, 0, 0];
    for (const n of jogo) {
      vezes += saidas(n);
      if (tabela[n - 1].virada === 0) novas++;
      faixas['ABC'.indexOf(tabela[n - 1].faixa)]++;
      if (n % 2 === 0) pares++;
    }
    const mistura = base === 'virada' ? notaMistura[novas] : jeitos(faixas) / maisJeitos;
    return { vezes, novas, pares, faixas, nota: 50 * notaVezes(vezes) + 25 * mistura + 25 * notaPares[pares] };
  };
}

export function melhoresJogos(marcadas: number[], tamanho: number, quantos: number, tabela: Dezena[], base: Base = 'virada', limite = 0): Melhor[] {
  const total = combinacoes(marcadas.length, tamanho);
  const alvo = Math.min(quantos, total);
  if (alvo < 1) return [];
  const avaliar = avaliador(marcadas, tamanho, tabela, base);
  const todos: Melhor[] = Array.from({ length: total }, (_, indice) => ({ indice, ...avaliar(jogoNumero(marcadas, tamanho, indice)) }));
  const ordem = (a: Melhor, b: Melhor) => b.nota - a.nota || a.indice - b.indice;
  todos.sort(ordem);

  // Se alguma dezena marcada ficou de fora, troca um jogo por outro que tenha essa dezena
  const dezenasDe = (m: Melhor) => jogoNumero(marcadas, tamanho, m.indice);
  // limite = em quantos jogos o mesmo grupo de dezenas pode aparecer; 0 = tanto faz
  const mascaras = limite ? todos.map((m) => mascara(marcadas, dezenasDe(m))) : [];
  const escolhidos = limite ? limitarRepetidos(mascaras, marcadas.length, limite, alvo).map((i) => todos[i]!) : todos.slice(0, alvo);
  const respeita = (lista: Melhor[]) => !limite || maiorRepeticao(lista.map((m) => mascara(marcadas, dezenasDe(m)))) <= limite;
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
    // com limite, o jogo que entra não pode repetir demais; se não der para trocar, fica como está
    const troca = (sai: number) => escolhidos.map((m, i) => (i === sai ? entra : m));
    const novo = new Set(dezenasDe(entra));
    // sai o de menor nota entre os que deixam menos dezenas de fora
    let sai = -1;
    let perde = traz; // só troca se ganhar dezenas
    for (let i = escolhidos.length - 1; i >= 0; i--) {
      const q = dezenasDe(escolhidos[i]).filter((n) => usos.get(n) === 1 && !novo.has(n)).length;
      if (q < perde && respeita(troca(i))) { sai = i; perde = q; }
    }
    if (sai < 0) break;
    somar(escolhidos[sai], -1);
    somar(entra, 1);
    escolhidos[sai] = entra;
  }
  return escolhidos.sort(ordem);
}
