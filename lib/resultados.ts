// Conferidor: busca os resultados oficiais na API pública da Caixa (direto do navegador)
// e confere os jogos salvos no histórico contra o sorteio certo de cada jogo.
import { Game, LotteryType } from '../types';
import { LOTTERY_CONFIGS } from '../constants';

const API = 'https://servicebus2.caixa.gov.br/portaldeloterias/api';
const SLUG: Record<LotteryType, string> = {
  MEGA_SENA: 'megasena',
  QUINA: 'quina',
  LOTOFACIL: 'lotofacil',
  TIMEMANIA: 'timemania',
};
// Menor número de acertos que já paga prêmio
export const MIN_PREMIO: Record<LotteryType, number> = {
  MEGA_SENA: 4,
  QUINA: 2,
  LOTOFACIL: 11,
  TIMEMANIA: 3,
};
const MAX_VOLTAR = 15; // concursos anteriores buscados no máximo, por loteria

export interface Sorteio {
  numero: number;
  data: string;          // dd/mm/aaaa
  fechamento: number;    // apostas fecham às 19h (Brasília) do dia do sorteio
  dezenas: number[];
  faixas: { acertos: number; ganhadores: number; valor: number }[];
  proximaData?: string;
  especial?: boolean;     // Mega da Virada e outros concursos especiais
}

export interface Conferencia {
  status: 'aguardando' | 'conferido' | 'sem-dados';
  sorteio?: Sorteio;
  acertos?: number;
  premiado?: boolean;
  valorFaixa?: number;
  proximaData?: string;
}

function parseSorteio(d: any): Sorteio {
  const [dia, mes, ano] = String(d.dataApuracao).split('/').map(Number);
  return {
    numero: d.numero,
    data: d.dataApuracao,
    fechamento: Date.UTC(ano, mes - 1, dia, 22, 0), // 19h em Brasília = 22h UTC
    dezenas: (d.listaDezenas || []).map((n: string) => parseInt(n, 10)),
    faixas: (d.listaRateioPremio || [])
      .map((f: any) => ({
        acertos: parseInt(String(f.descricaoFaixa).match(/(\d+)\s*acertos?/i)?.[1] || '0', 10),
        ganhadores: f.numeroDeGanhadores || 0,
        valor: f.valorPremio || 0,
      }))
      .filter((f: any) => f.acertos > 0),
    proximaData: d.dataProximoConcurso,
    especial: d.indicadorConcursoEspecial === 2,
  };
}

export async function buscar(tipo: LotteryType, numero?: number): Promise<Sorteio> {
  const r = await fetch(`${API}/${SLUG[tipo]}${numero ? '/' + numero : ''}`, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`Caixa ${r.status}`);
  return parseSorteio(await r.json());
}

// Busca o último sorteio e volta concurso a concurso até cobrir o jogo mais antigo
export async function sorteiosPara(tipo: LotteryType, maisAntigo: number): Promise<Sorteio[]> {
  const lista: Sorteio[] = [await buscar(tipo)];
  for (let i = 0; i < MAX_VOLTAR; i++) {
    const ultimo = lista[lista.length - 1];
    // o sorteio anterior só interessa se ainda há jogo salvo antes do fechamento dele
    if (maisAntigo >= ultimo.fechamento || ultimo.numero <= 1) break;
    const anterior = await buscar(tipo, ultimo.numero - 1);
    if (maisAntigo >= anterior.fechamento) break;
    lista.push(anterior);
  }
  return lista; // do mais novo para o mais antigo
}

// O jogo vale para o primeiro sorteio cujo fechamento é depois do momento em que foi salvo
export function conferir(game: Game, sorteios: Sorteio[] | undefined): Conferencia {
  if (!sorteios || sorteios.length === 0) return { status: 'sem-dados' };
  const candidatos = sorteios.filter((s) => s.fechamento > game.timestamp);
  if (candidatos.length === 0) return { status: 'aguardando', proximaData: sorteios[0].proximaData };
  const sorteio = candidatos[candidatos.length - 1];
  const acertos = game.numbers.filter((n) => sorteio.dezenas.includes(n)).length;
  const premiado = acertos >= MIN_PREMIO[game.lotteryType];
  // valor da faixa vale para aposta simples; com mais dezenas o prêmio real é diferente
  const faixa = game.numbers.length === LOTTERY_CONFIGS[game.lotteryType].minNumbers
    ? sorteio.faixas.find((f) => f.acertos === acertos)
    : undefined;
  return { status: 'conferido', sorteio, acertos, premiado, valorFaixa: premiado ? faixa?.valor : undefined };
}
