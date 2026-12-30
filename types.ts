
export type LotteryType = 'MEGA_SENA' | 'LOTOFACIL' | 'QUINA' | 'TIMEMANIA' | 'DUPLA_SENA' | 'MAIS_MILIONARIA' | 'DIA_DE_SORTE';

export interface PriceTableEntry {
  numbers: number;
  price: number;
}

export interface LotteryConfig {
  name: string;
  minNumbers: number;
  maxNumbers: number;
  rangeMax: number;
  prices: PriceTableEntry[];
  color: string;
}

export interface Game {
  id: string;
  lotteryType: LotteryType;
  numbers: number[];
  numDezenas: number;
  timestamp: number;
  cost: number;
  trevos?: number[]; // só na +Milionária
  mes?: number; // só no Dia de Sorte (1 a 12)
  source?: string; // Ex: 'Gerador', 'Orçamento', 'Sonho'
}

export interface User {
  email: string;
  name?: string;
}
