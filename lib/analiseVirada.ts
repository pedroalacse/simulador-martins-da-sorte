// "Receita" de cada Mega da Virada: de onde vieram as 6 dezenas, olhando só o que já tinha saído antes dela.
import { SorteioEspecial } from './estatisticas';

export interface Receita {
  sorteio: SorteioEspecial;
  nova: boolean[];      // dezena que nunca tinha saído numa Virada
  jaSairam: number;
  novas: number;
  mais: number;         // entre as 20 que mais tinham saído nos sorteios normais
  meio: number;
  menos: number;
  pares: number;
  repetidas: number;    // também saíram na Virada anterior
  esperadoJaSairam: number;
}

export function receitas(viradas: SorteioEspecial[]): Receita[] {
  const vistas = new Set<number>();
  let anterior: number[] = [];
  return viradas.map((sorteio) => {
    const { dezenas, faixas = '' } = sorteio;
    const nova = dezenas.map((n) => !vistas.has(n));
    const novas = nova.filter(Boolean).length;
    const faixa = (f: string) => faixas.split('').filter((x) => x === f).length;
    const r: Receita = {
      sorteio, nova, novas,
      jaSairam: 6 - novas,
      mais: faixa('A'), meio: faixa('B'), menos: faixa('C'),
      pares: dezenas.filter((n) => n % 2 === 0).length,
      repetidas: dezenas.filter((n) => anterior.includes(n)).length,
      esperadoJaSairam: vistas.size / 10,
    };
    dezenas.forEach((n) => vistas.add(n));
    anterior = dezenas;
    return r;
  });
}

const comb = (n: number, k: number): number => {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
};

// Chance de o próximo sorteio ter x dezenas de um grupo com `grupo` dezenas (sorteio de 6 entre 60)
export const chance = (grupo: number, x: number, total = 6) => (comb(grupo, x) * comb(60 - grupo, total - x)) / comb(60, total);
