// Conferidor: busca os resultados oficiais na API pública da Caixa (direto do navegador)
// e confere os jogos salvos no histórico contra o sorteio certo de cada jogo.
import { Game, LotteryType } from '../types';
import { LOTTERY_CONFIGS } from '../constants';
import { MESES } from './extras';
import { combinacoes } from './desdobrar';

const API = 'https://servicebus2.caixa.gov.br/portaldeloterias/api';
const SLUG: Record<LotteryType, string> = {
  MEGA_SENA: 'megasena',
  QUINA: 'quina',
  LOTOFACIL: 'lotofacil',
  TIMEMANIA: 'timemania',
  DUPLA_SENA: 'duplasena',
  MAIS_MILIONARIA: 'maismilionaria',
  DIA_DE_SORTE: 'diadesorte',
};
// Menor número de acertos que já paga prêmio
export const MIN_PREMIO: Record<LotteryType, number> = {
  MEGA_SENA: 4,
  QUINA: 2,
  LOTOFACIL: 11,
  TIMEMANIA: 3,
  DUPLA_SENA: 3,
  MAIS_MILIONARIA: 4, // com 2 ou 3 acertos, precisa de trevo (ver avaliar)
  DIA_DE_SORTE: 4, // ou só o Mês da Sorte (ver avaliar)
};
const MAX_VOLTAR = 15; // concursos anteriores buscados no máximo, por loteria

export interface Sorteio {
  numero: number;
  data: string;          // dd/mm/aaaa
  fechamento: number;    // quando as apostas fecham (ver fechamentoDe)
  dezenas: number[];
  dezenas2?: number[];    // segundo sorteio da Dupla Sena
  trevos?: number[];      // +Milionária
  mes?: number;           // Dia de Sorte (1 a 12)
  faixas: { acertos: number; ganhadores: number; valor: number; trevos?: number[]; sorteio?: number; mes?: boolean }[];
  proximaData?: string;
  especial?: boolean;     // Mega da Virada e outros concursos especiais
}

export interface Conferencia {
  status: 'aguardando' | 'conferido' | 'sem-dados';
  sorteio?: Sorteio;
  acertos?: number;       // na Dupla Sena, o melhor dos dois sorteios
  detalhe?: string;       // ex.: 5 acertos e 1 trevo
  premiado?: boolean;
  valorFaixa?: number;
  proximaData?: string;
}

// a Caixa manda "Abril" em alguns concursos e "4" em outros
function lerMes(v: unknown): number | undefined {
  const t = String(v ?? '').trim().toLowerCase();
  const n = /^\d+$/.test(t) ? Number(t) : MESES.findIndex((m) => m.toLowerCase() === t) + 1;
  return n >= 1 && n <= 12 ? n : undefined;
}

// Horário de Brasília (UTC-3) em que as apostas fecham. Um jogo salvo depois disso vale para o concurso seguinte.
function fechamentoDe(tipoJogo: string, dia: number, mes: number, ano: number): number {
  if (tipoJogo === 'MEGA_SENA' && mes === 1 && dia === 1) return Date.UTC(ano, 0, 1, 1, 0); // Virada: 22h de 31/12
  if (mes === 12 && dia === 24) return Date.UTC(ano, 11, 24, 19, 0); // véspera de Natal: 16h
  const domingo = new Date(Date.UTC(ano, mes - 1, dia)).getUTCDay() === 0;
  if (domingo) return Date.UTC(ano, mes - 1, dia, 13, 30); // sorteio às 11h: 10h30
  return Date.UTC(ano, mes - 1, dia, 23, 30); // sorteio às 21h: 20h30
}

function parseSorteio(d: any): Sorteio {
  const [dia, mes, ano] = String(d.dataApuracao).split('/').map(Number);
  return {
    numero: d.numero,
    data: d.dataApuracao,
    fechamento: fechamentoDe(d.tipoJogo, dia, mes, ano),
    dezenas: (d.listaDezenas || []).map((n: string) => parseInt(n, 10)),
    dezenas2: d.listaDezenasSegundoSorteio?.map((n: string) => parseInt(n, 10)),
    trevos: d.trevosSorteados?.map((n: string) => parseInt(n, 10)),
    mes: d.tipoJogo === 'DIA_DE_SORTE' ? lerMes(d.nomeTimeCoracaoMesSorte) : undefined,
    faixas: (d.listaRateioPremio || [])
      .map((f: any) => ({
        acertos: parseInt(String(f.descricaoFaixa).match(/(\d+)\s*acertos?/i)?.[1] || '0', 10),
        ganhadores: f.numeroDeGanhadores || 0,
        valor: f.valorPremio || 0,
        // "1 ou nenhum trevo", "1 trevo", "2 trevos"
        trevos: /nenhum trevo/i.test(f.descricaoFaixa) ? [0, 1] : /trevo/i.test(f.descricaoFaixa) ? [parseInt(String(f.descricaoFaixa).match(/(\d+)\s*trevo/i)?.[1] || '0', 10)] : undefined,
        sorteio: d.tipoJogo === 'DUPLA_SENA' && f.faixa > 4 ? 2 : 1,
        mes: /m[eê]s/i.test(f.descricaoFaixa),
      }))
      .filter((f: any) => f.acertos > 0 || f.mes),
    proximaData: d.dataProximoConcurso,
    especial: d.indicadorConcursoEspecial === 2,
  };
}

async function pegar(tipo: LotteryType, numero?: number): Promise<Sorteio> {
  const r = await fetch(`${API}/${SLUG[tipo]}${numero ? '/' + numero : ''}`, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`Caixa ${r.status}`);
  return parseSorteio(await r.json());
}

// já passou da hora do sorteio marcado para depois deste?
function proximoJaFoi(tipo: LotteryType, s: Sorteio): boolean {
  const [dia, mes, ano] = (s.proximaData ?? '').split('/').map(Number);
  return !!dia && !!mes && !!ano && fechamentoDe(tipo, dia, mes, ano) < Date.now();
}

/** Um concurso pelo número ou, sem número, o mais novo. */
export async function buscar(tipo: LotteryType, numero?: number): Promise<Sorteio> {
  let s = await pegar(tipo, numero);
  if (numero) return s;
  // o endereço do "último" da Caixa às vezes atrasa (na Virada 2026 ficou no 3099 com o 3100 já publicado)
  for (let i = 0; i < 5 && proximoJaFoi(tipo, s); i++) {
    const seguinte = await pegar(tipo, s.numero + 1).catch(() => null);
    if (!seguinte || seguinte.dezenas.length === 0) break;
    s = seguinte;
  }
  return s;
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

const plural = (n: number, nome: string) => `${n} ${nome}${n === 1 ? '' : 's'}`;

// Um jogo com mais dezenas vale por vários jogos simples: soma o prêmio de cada um.
// Devolve 0 quando falta o valor de alguma faixa (rateio ainda não publicado ou faixa sem ganhador).
function somaDosPremios(game: Game, acertos: number, faixas: Sorteio['faixas']): number {
  const minimo = LOTTERY_CONFIGS[game.lotteryType].minNumbers;
  const n = game.numbers.length;
  let total = 0;
  for (let j = MIN_PREMIO[game.lotteryType]; j <= acertos; j++) {
    if (minimo - j > n - acertos) continue;
    const vezes = combinacoes(acertos, j) * combinacoes(n - acertos, minimo - j);
    const valor = faixas.find((f) => f.acertos === j && !f.mes)?.valor ?? 0;
    if (valor <= 0) return 0;
    total += vezes * valor;
  }
  return total;
}

export interface Correcao { acertos: number; premiado: boolean; detalhe: string; valor: number }

/** Compara um jogo com um sorteio. O valor é 0 quando não dá para saber o prêmio. */
export function corrigir(game: Game, s: Sorteio): Correcao {
  const c = avaliar(game, s);
  const simples = game.numbers.length === LOTTERY_CONFIGS[game.lotteryType].minNumbers && (game.trevos?.length ?? 2) === 2;
  const calculado = game.lotteryType !== 'MAIS_MILIONARIA' && game.lotteryType !== 'DIA_DE_SORTE';
  return { ...c, valor: c.premiado && (simples || calculado) ? c.valor : 0 };
}

/** Nome que o povo dá ao prêmio: quadra, quina, sena... */
export function nomeDoPremio(tipo: LotteryType, acertos: number): string {
  if (acertos < MIN_PREMIO[tipo] || !['MEGA_SENA', 'QUINA', 'DUPLA_SENA'].includes(tipo)) return '';
  return ({ 2: 'Duque', 3: 'Terno', 4: 'Quadra', 5: 'Quina', 6: 'Sena' } as Record<number, string>)[acertos] ?? '';
}

/** Quantas dezenas a Caixa sorteia em cada loteria. */
export const SORTEADAS: Record<LotteryType, number> = { MEGA_SENA: 6, QUINA: 5, LOTOFACIL: 15, TIMEMANIA: 7, DUPLA_SENA: 6, MAIS_MILIONARIA: 6, DIA_DE_SORTE: 7 };

function avaliar(game: Game, s: Sorteio): Correcao {
  const contar = (l: number[] = []) => game.numbers.filter((n) => l.includes(n)).length;
  const minimo = MIN_PREMIO[game.lotteryType];
  const a = contar(s.dezenas);
  const valor = (achar: (f: Sorteio['faixas'][number]) => boolean) => s.faixas.find(achar)?.valor ?? 0;
  if (game.lotteryType === 'DUPLA_SENA') {
    const b = contar(s.dezenas2);
    // premiado nos dois sorteios, mas sem o valor de um deles: não mostra um total pela metade
    const duplo = (x: number, y: number) => ((a >= minimo && !x) || (b >= minimo && !y) ? 0 : x + y);
    return {
      acertos: Math.max(a, b),
      premiado: a >= minimo || b >= minimo,
      detalhe: `${plural(a, 'acerto')} no 1º sorteio e ${b} no 2º`,
      valor: duplo(somaDosPremios(game, a, s.faixas.filter((f) => f.sorteio === 1)), somaDosPremios(game, b, s.faixas.filter((f) => f.sorteio === 2))),
    };
  }
  if (game.lotteryType === 'MAIS_MILIONARIA') {
    const t = (game.trevos ?? []).filter((x) => s.trevos?.includes(x)).length;
    return {
      acertos: a,
      premiado: a >= minimo || (a >= 2 && t >= 1),
      detalhe: `${plural(a, 'acerto')} e ${plural(t, 'trevo')}`,
      valor: valor((f) => f.acertos === a && !!f.trevos?.includes(t)),
    };
  }
  if (game.lotteryType === 'DIA_DE_SORTE') {
    const mes = !!game.mes && game.mes === s.mes;
    return {
      acertos: a,
      premiado: a >= minimo || mes,
      detalhe: `${plural(a, 'acerto')}, ${mes ? 'acertou' : 'errou'} o mês`,
      valor: valor((f) => !f.mes && f.acertos === a) + (mes ? valor((f) => !!f.mes) : 0),
    };
  }
  return { acertos: a, premiado: a >= minimo, detalhe: plural(a, 'acerto'), valor: somaDosPremios(game, a, s.faixas) };
}

// O jogo vale para o primeiro sorteio cujo fechamento é depois do momento em que foi salvo
export function conferir(game: Game, sorteios: Sorteio[] | undefined): Conferencia {
  if (!sorteios || sorteios.length === 0) return { status: 'sem-dados' };
  const candidatos = sorteios.filter((s) => s.fechamento > game.timestamp);
  if (candidatos.length === 0) return { status: 'aguardando', proximaData: sorteios[0].proximaData };
  const sorteio = candidatos[candidatos.length - 1];
  const { acertos, premiado, detalhe, valor } = corrigir(game, sorteio);
  return { status: 'conferido', sorteio, acertos, detalhe, premiado, valorFaixa: premiado ? valor || undefined : undefined };
}
