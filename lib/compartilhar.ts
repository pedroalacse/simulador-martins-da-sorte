import { Game, LotteryType } from '../types';
import { LOTTERY_CONFIGS, SITE_URL } from '../constants';
import { TOTAL_TREVOS, temMes, temTrevos, textoExtra, vezesDosTrevos } from './extras';

// Link compartilhado: SITE_URL/#jogos=M04122335415.lq3k2a_L0102...
// Cada jogo = letra da loteria + dezenas com 2 dígitos + "-" e trevos ou mês (se tiver) + "." + data do jogo (base 36).
const CODIGO: Record<LotteryType, string> = { MEGA_SENA: 'M', LOTOFACIL: 'L', QUINA: 'Q', TIMEMANIA: 'T', DUPLA_SENA: 'D', MAIS_MILIONARIA: 'P', DIA_DE_SORTE: 'S' };
const TIPO_DO_CODIGO: Record<string, LotteryType> = { M: 'MEGA_SENA', L: 'LOTOFACIL', Q: 'QUINA', T: 'TIMEMANIA', D: 'DUPLA_SENA', P: 'MAIS_MILIONARIA', S: 'DIA_DE_SORTE' };

export const MAX_JOGOS_NO_LINK = 20;

const dois = (n: number) => (n < 10 ? `0${n}` : `${n}`);

export function linkDosJogos(games: Game[]): string {
  const partes = games.slice(0, MAX_JOGOS_NO_LINK).map(
    (g) => CODIGO[g.lotteryType] + g.numbers.map(dois).join('') + (g.trevos ? '-' + g.trevos.map(dois).join('') : g.mes ? '-' + dois(g.mes) : '') + '.' + g.timestamp.toString(36)
  );
  return `${SITE_URL}/#jogos=${partes.join('_')}`;
}

export function textoDosJogos(games: Game[]): string {
  const lista = games.slice(0, MAX_JOGOS_NO_LINK);
  const linhas = lista.map((g) => {
    const cfg = LOTTERY_CONFIGS[g.lotteryType];
    const data = new Date(g.timestamp).toLocaleDateString('pt-BR');
    return `*${cfg.name}* (${g.numDezenas} dezenas, ${data})\n${g.numbers.map(dois).join(' - ')}${textoExtra(g) ? '\n' + textoExtra(g) : ''}`;
  });
  const titulo = lista.length === 1 ? '🍀 Meu jogo no Marjosompe da Sorte' : `🍀 Meus ${lista.length} jogos no Marjosompe da Sorte`;
  const resto = games.length > lista.length ? `\n\n(+${games.length - lista.length} jogos não couberam nesta mensagem)` : '';
  return `${titulo}\n\n${linhas.join('\n\n')}${resto}\n\n👉 Abra o link para conferir os resultados ou montar os seus jogos:\n${linkDosJogos(lista)}`;
}

/** Lê os jogos de um link compartilhado (#jogos=...). Ignora qualquer coisa inválida. */
export function jogosDoLink(hash: string): Game[] {
  const m = hash.match(/jogos=([A-Za-z0-9._-]+)/);
  if (!m) return [];
  const jogos: Game[] = [];
  for (const parte of m[1].split('_').slice(0, MAX_JOGOS_NO_LINK)) {
    const p = parte.match(/^([MLQTDPS])(\d+)(?:-(\d+))?\.([0-9a-z]+)$/);
    if (!p || p[2].length % 2 !== 0) continue;
    const tipo = TIPO_DO_CODIGO[p[1]];
    const cfg = LOTTERY_CONFIGS[tipo];
    const numeros = (p[2].match(/\d\d/g) || []).map(Number);
    const unicos = [...new Set(numeros)].sort((a, b) => a - b);
    const preco = cfg.prices.find((x) => x.numbers === unicos.length);
    const valido = unicos.length === numeros.length && preco && unicos.every((n) => n >= 1 && n <= cfg.rangeMax);
    const extras = (p[3]?.match(/\d\d/g) || []).map(Number);
    const trevos = temTrevos(tipo) ? [...new Set(extras)].sort((a, b) => a - b) : undefined;
    const mes = temMes(tipo) ? extras[0] : undefined;
    if (trevos && (trevos.length < 2 || trevos.some((t) => t < 1 || t > TOTAL_TREVOS))) continue;
    if (temMes(tipo) && !(mes && mes <= 12)) continue;
    const ts = parseInt(p[4], 36);
    if (!valido || !Number.isFinite(ts) || ts > Date.now() + 86400000) continue;
    jogos.push({
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      lotteryType: tipo,
      numbers: unicos,
      numDezenas: unicos.length,
      timestamp: ts,
      cost: preco!.price * vezesDosTrevos(tipo, trevos?.length ?? 0),
      ...(trevos && { trevos }),
      ...(mes && { mes }),
      source: 'Compartilhado',
    });
  }
  return jogos;
}

/** Mesmo jogo (loteria + dezenas + data) já está no histórico? */
export function mesmoJogo(a: Game, b: Game): boolean {
  return a.lotteryType === b.lotteryType && a.timestamp === b.timestamp && a.numbers.join() === b.numbers.join()
    && String(a.trevos ?? '') === String(b.trevos ?? '') && a.mes === b.mes;
}
