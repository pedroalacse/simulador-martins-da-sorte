// Perfil de uma loteria: tudo o que o resumo "para montar o jogo" precisa, somado sorteio a sorteio.

/** Contas que dependem só das dezenas de cada sorteio */
export interface Formato {
  somas: number[];   // posição = soma das dezenas dividida por 10, sem a sobra (12 = de 120 a 129)
  seguidas: number;  // sorteios com pelo menos duas dezenas seguidas, como 14 e 15
  baixas: number[];  // posição = quantas dezenas saíram na primeira metade do volante
}

export interface Perfil extends Formato {
  sorteios: number;
  contagem: number[];  // posição 0 = dezena 01
  atraso: number[];    // há quantos concursos a dezena não sai
  pares: number[];     // posição = quantas pares saíram no sorteio
  repetidas: number[]; // posição = quantas dezenas vieram do concurso anterior
  ultima: number[];
}

const zeros = (n: number): number[] => Array(n).fill(0);
export const metade = (max: number) => Math.floor(max / 2);

export function formatoVazio(max: number, k: number): Formato {
  const maiorSoma = k * max - (k * (k - 1)) / 2;
  return { somas: zeros(Math.floor(maiorSoma / 10) + 1), seguidas: 0, baixas: zeros(k + 1) };
}

export function somarFormato(f: Formato, dezenas: number[], max: number) {
  f.somas[Math.floor(dezenas.reduce((a, n) => a + n, 0) / 10)]++;
  if (dezenas.some((n) => dezenas.includes(n + 1))) f.seguidas++;
  f.baixas[dezenas.filter((n) => n <= metade(max)).length]++;
}

export const perfilVazio = (max: number, k: number): Perfil => ({
  sorteios: 0, contagem: zeros(max), atraso: zeros(max), pares: zeros(k + 1), repetidas: zeros(k + 1), ultima: [], ...formatoVazio(max, k),
});

export function somarNoPerfil(p: Perfil, dezenas: number[]) {
  p.sorteios++;
  p.atraso.forEach((_, i) => { p.atraso[i]++; });
  dezenas.forEach((n) => { p.contagem[n - 1]++; p.atraso[n - 1] = 0; });
  p.pares[dezenas.filter((n) => n % 2 === 0).length]++;
  if (p.ultima.length) p.repetidas[dezenas.filter((n) => p.ultima.includes(n)).length]++;
  somarFormato(p, dezenas, p.contagem.length);
  p.ultima = dezenas;
}

export function perfilDe(sorteios: number[][], max: number, k: number): Perfil {
  const p = perfilVazio(max, k);
  sorteios.forEach((d) => somarNoPerfil(p, d));
  return p;
}

// ===== Textos do resumo =====

const dois = (n: number) => String(n).padStart(2, '0');
const qtd = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const total = (l: number[]) => l.reduce((a, b) => a + b, 0);
const maisComum = (l: number[]) => l.indexOf(Math.max(...l));
/** Com poucos sorteios a porcentagem engana: mostra "8 de 16" */
const parte = (v: number, t: number) => (t < 100 ? `${v} de ${t}` : `${Math.round((100 * v) / t)}%`);

/** Menor faixa em volta do meio que junta pelo menos 80% dos sorteios */
export function faixaDaSoma(somas: number[]): { de: number; ate: number; vezes: number } {
  const t = total(somas);
  let i = 0;
  for (let a = somas[0]; a < t / 2; a += somas[++i]);
  let de = i, ate = i, vezes = somas[i];
  while (vezes < t * 0.8) {
    const antes = somas[de - 1] ?? -1, depois = somas[ate + 1] ?? -1;
    if (antes > depois) vezes += somas[--de]; else vezes += somas[++ate];
  }
  return { de: de * 10, ate: ate * 10 + 9, vezes };
}

export interface Destaques {
  mais: { n: number; q: number }[];
  menos: { n: number; q: number }[];
  nunca: number[];
  atrasadas: { n: number; q: number }[]; // q = concursos sem sair
}

export function destaques(p: Perfil): Destaques {
  const max = p.contagem.length;
  const quantas = Math.min(10, Math.floor(max / 5));
  const ordem = p.contagem.map((q, i) => ({ n: i + 1, q })).sort((a, b) => b.q - a.q || a.n - b.n);
  // com poucos sorteios há muito empate: não corta no meio de um grupo empatado
  const corte = p.sorteios < 100 ? ordem[quantas - 1].q : Infinity;
  return {
    mais: ordem.filter((d, i) => i < quantas || d.q >= corte),
    menos: ordem.slice().sort((a, b) => a.q - b.q || a.n - b.n).slice(0, quantas),
    nunca: ordem.filter((d) => d.q === 0).map((d) => d.n),
    atrasadas: p.atraso.map((q, i) => ({ n: i + 1, q })).filter((d) => p.contagem[d.n - 1] > 0).sort((a, b) => b.q - a.q || a.n - b.n).slice(0, quantas),
  };
}

export interface Frase { titulo: string; texto: string }

/** nomes: como chamar cada sorteio ("concursos" ou, na Virada, "edições") */
export function frases(p: Perfil, nomes = 'concursos'): Frase[] {
  const max = p.contagem.length;
  const k = p.pares.length - 1;
  const m = metade(max);
  const comparados = total(p.repetidas);
  const r = maisComum(p.repetidas);
  const par = maisComum(p.pares);
  const b = maisComum(p.baixas);
  const s = faixaDaSoma(p.somas);
  return [
    {
      titulo: 'Repetidas do anterior',
      texto: r === 0
        ? `Em ${parte(p.repetidas[0], comparados)} ${p.sorteios < 100 ? '' : 'dos '}${nomes}, nenhuma dezena repetiu do sorteio anterior.`
        : `O mais comum é repetir ${qtd(r, 'dezena', 'dezenas')} do sorteio anterior (${parte(p.repetidas[r], comparados)}).`,
    },
    { titulo: 'Pares e ímpares', texto: `A mistura que mais saiu foi ${qtd(par, 'par', 'pares')} e ${qtd(k - par, 'ímpar', 'ímpares')} (${parte(p.pares[par], p.sorteios)}).` },
    { titulo: 'Baixas e altas', texto: `O mais comum foi ${qtd(b, 'dezena', 'dezenas')} de 01 a ${dois(m)} e ${k - b} de ${dois(m + 1)} a ${dois(max)} (${parte(p.baixas[b], p.sorteios)}).` },
    { titulo: 'Soma das dezenas', texto: `Na maioria das vezes ficou entre ${s.de} e ${s.ate} (${parte(s.vezes, p.sorteios)}).` },
    { titulo: 'Dezenas seguidas', texto: `Dezenas vizinhas, como 14 e 15, saíram juntas em ${parte(p.seguidas, p.sorteios)} ${p.sorteios < 100 ? '' : 'dos '}${nomes}.` },
  ];
}
