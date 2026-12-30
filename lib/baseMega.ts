// Gerado dos concursos normais da Mega-Sena até o 3099 (sem Virada e especiais). Os seguintes são somados em estatisticas.ts.
import type { Perfil } from './perfil';

export const PERFIL_NORMAL: Omit<Perfil, 'sorteios' | 'contagem'> = {
  atraso: [5, 22, 7, 8, 20, 12, 21, 2, 5, 9, 6, 2, 19, 1, 39, 1, 5, 10, 8, 6, 11, 5, 8, 11, 1, 52, 9, 0, 7, 0, 15, 6, 0, 1, 1, 3, 2, 13, 2, 6, 20, 18, 0, 3, 28, 4, 4, 12, 6, 12, 0, 28, 3, 16, 24, 41, 0, 10, 3, 2],
  pares: [40, 269, 743, 949, 748, 294, 38],
  repetidas: [1597, 1205, 252, 24, 1, 1, 0],
  ultima: [28, 30, 33, 43, 51, 57],
  somas: [0, 0, 0, 0, 0, 0, 3, 10, 15, 28, 41, 74, 103, 154, 233, 216, 261, 267, 323, 271, 281, 232, 181, 141, 102, 70, 30, 20, 13, 9, 0, 2, 0, 1, 0],
  seguidas: 1295,
  baixas: [30, 254, 770, 1046, 701, 246, 34],
};
