// PDF com os jogos guardados no Histórico: dezenas, data, valor e, quando já foi conferido, o resultado.
import { LOTTERY_CONFIGS, SITE_URL } from '../constants';
import { Game, LotteryType } from '../types';
import { textoExtra } from './extras';
import { ALTURA, BRANCO, CINZA, CLARO, Cor, ESCURO, LARANJA, LARGURA, Pdf, VERDE } from './pdf';

const COR: Record<LotteryType, Cor> = {
  MEGA_SENA: [22, 163, 74], LOTOFACIL: [147, 51, 234], QUINA: [37, 99, 235], TIMEMANIA: [161, 98, 7],
  DUPLA_SENA: [159, 18, 57], MAIS_MILIONARIA: [55, 48, 163], DIA_DE_SORTE: [180, 83, 9],
};
const M = 40;
const FIM = ALTURA - 60;
const POR_LINHA = 13;
const reais = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export interface JogoNoPdf { jogo: Game; resultado?: string; premiado?: boolean }

export function pdfDosJogos(lista: JogoNoPdf[], hoje = new Date()): Blob {
  const pdf = new Pdf();
  const total = lista.reduce((a, { jogo }) => a + jogo.cost, 0);
  pdf.retangulo(0, 0, LARGURA, 84, VERDE);
  pdf.texto('Meus jogos', M, 40, 22, BRANCO, true);
  pdf.texto(`Marjosompe da Sorte. Feito em ${hoje.toLocaleDateString('pt-BR')}.`, M, 62, 10, BRANCO);
  pdf.texto(`${lista.length} ${lista.length === 1 ? 'jogo' : 'jogos'}. Valor total: ${reais(total)}`, M, 110, 13, ESCURO, true);
  pdf.texto('São simulações, não apostas. O jogo só vale se for registrado na lotérica ou nos canais da Caixa.', M, 127, 9, CINZA);
  let y = 142;

  lista.forEach(({ jogo: g, resultado, premiado }, i) => {
    const cor = COR[g.lotteryType];
    const extra = textoExtra(g);
    const linhas = Math.ceil(g.numbers.length / POR_LINHA);
    const altura = 30 + linhas * 27 + (extra ? 15 : 0) + (resultado ? 15 : 0) + 4;
    if (y + altura > FIM) { pdf.novaPagina(); y = 45; }
    pdf.retangulo(M, y, LARGURA - 2 * M, altura, CLARO);
    pdf.retangulo(M, y, 5, altura, cor);
    const x = M + 18;
    const quando = new Date(g.timestamp);
    pdf.texto(`${i + 1}. ${LOTTERY_CONFIGS[g.lotteryType].name}`, x, y + 19, 12, ESCURO, true);
    pdf.texto(`${g.numDezenas} dezenas, ${quando.toLocaleDateString('pt-BR')} às ${quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, x + 130, y + 19, 10, CINZA);
    pdf.texto(reais(g.cost), LARGURA - M - 90, y + 19, 12, ESCURO, true);
    g.numbers.forEach((n, j) => pdf.bola(n, x + 11 + (j % POR_LINHA) * 27, y + 41 + Math.floor(j / POR_LINHA) * 27, 11, cor));
    let base = y + 30 + linhas * 27 + 9;
    if (extra) { pdf.texto(extra, x, base, 10, ESCURO, true); base += 15; }
    if (resultado) pdf.texto(resultado, x, base, 10, premiado ? LARANJA : CINZA, !!premiado);
    y += altura + 8;
  });

  pdf.rodape(`${SITE_URL.replace(/^https?:\/\//, '')}   Proibido para menores de 18 anos. Jogue com responsabilidade.`, CINZA);
  return pdf.arquivo('Meus jogos - Marjosompe da Sorte');
}
