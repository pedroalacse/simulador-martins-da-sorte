// O que alguns jogos têm além das dezenas: trevos (+Milionária) e Mês da Sorte (Dia de Sorte).
import { LotteryType } from '../types';
import { combinacoes } from './desdobrar';

export interface Extra {
  trevos?: number[];
  mes?: number; // 1 a 12
}

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const TOTAL_TREVOS = 6;
export const MIN_TREVOS = 2;

export const temTrevos = (tipo: LotteryType) => tipo === 'MAIS_MILIONARIA';
export const temMes = (tipo: LotteryType) => tipo === 'DIA_DE_SORTE';

/** Mais de 2 trevos multiplica o preço: 3 trevos valem por 3 pares, 4 valem por 6... */
export const vezesDosTrevos = (tipo: LotteryType, quantos: number) =>
  temTrevos(tipo) ? combinacoes(Math.max(MIN_TREVOS, quantos), MIN_TREVOS) : 1;

/** Usa o que a pessoa escolheu e sorteia o que falta. */
export function completarExtra(tipo: LotteryType, escolha: Extra = {}): Extra {
  if (temTrevos(tipo)) {
    const trevos = [...(escolha.trevos ?? [])];
    while (trevos.length < MIN_TREVOS) {
      const t = 1 + Math.floor(Math.random() * TOTAL_TREVOS);
      if (!trevos.includes(t)) trevos.push(t);
    }
    return { trevos: trevos.sort((a, b) => a - b) };
  }
  if (temMes(tipo)) return { mes: escolha.mes || 1 + Math.floor(Math.random() * 12) };
  return {};
}

export function textoExtra({ trevos, mes }: Extra): string {
  if (trevos?.length) return `Trevos: ${trevos.join(', ')}`;
  if (mes) return `Mês da Sorte: ${MESES[mes - 1]}`;
  return '';
}
