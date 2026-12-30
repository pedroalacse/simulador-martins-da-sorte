// Desdobramento: a partir das dezenas escolhidas, monta os jogos menores que cabem nelas.

/** Quantos jogos diferentes de k dezenas existem dentro de n dezenas. */
export function combinacoes(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < Math.min(k, n - k); i++) r = (r * (n - i)) / (i + 1);
  return Math.round(r);
}

/** O jogo de número `indice` (a partir de 0), sem precisar montar todos os outros. */
export function jogoNumero(dezenas: number[], k: number, indice: number): number[] {
  const jogo: number[] = [];
  let resto = indice;
  for (let i = 0; jogo.length < k; i++) {
    const comEsta = combinacoes(dezenas.length - i - 1, k - jogo.length - 1);
    if (resto < comEsta) jogo.push(dezenas[i]);
    else resto -= comEsta;
  }
  return jogo;
}

/** Separa as dezenas em jogos que não têm nenhuma dezena em comum. */
export function separar(dezenas: number[], k: number): { jogos: number[][]; sobra: number[] } {
  const m = [...dezenas];
  for (let i = m.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [m[i], m[j]] = [m[j], m[i]];
  }
  const ordenar = (l: number[]) => l.sort((a, b) => a - b);
  const jogos: number[][] = [];
  while (m.length >= k) jogos.push(ordenar(m.splice(0, k)));
  return { jogos, sobra: ordenar(m) };
}
