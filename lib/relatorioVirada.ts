// Relatório em PDF da Mega da Virada: mais sorteadas, nunca sorteadas, resultados e repetições entre uma edição e a seguinte.
import { SITE_URL } from '../constants';
import { SorteioEspecial, contar } from './estatisticas';
import { chance } from './analiseVirada';
import { ALTURA, BRANCO, CINZA, CLARO, Cor, ESCURO, LARANJA, LARGURA, Pdf, VERDE } from './pdf';

export interface ResumoVirada {
  grupos: { vezes: number; dezenas: number[] }[]; // saíram 2 vezes ou mais, da maior quantidade para a menor
  umaVez: number[];
  nunca: number[];
  linhas: { sorteio: SorteioEspecial; repetidas: number[] | null }[]; // null = primeira edição, não tem anterior
  semRepetir: number;    // edições sem nenhuma dezena da anterior
  comparacoes: number;
}

export function resumoVirada(viradas: SorteioEspecial[]): ResumoVirada {
  const contagem = contar(viradas);
  const com = (q: number) => contagem.map((c, i) => (c === q ? i + 1 : 0)).filter(Boolean);
  const vezes = [...new Set(contagem)].filter((q) => q >= 2).sort((a, b) => b - a);
  const linhas = viradas.map((sorteio, i) => ({
    sorteio,
    repetidas: i === 0 ? null : sorteio.dezenas.filter((n) => viradas[i - 1].dezenas.includes(n)),
  }));
  return {
    grupos: vezes.map((q) => ({ vezes: q, dezenas: com(q) })),
    umaVez: com(1),
    nunca: com(0),
    linhas,
    semRepetir: linhas.filter((l) => l.repetidas?.length === 0).length,
    comparacoes: Math.max(0, viradas.length - 1),
  };
}

const M = 40; // margem
const FIM = ALTURA - 60;
const dois = (n: number) => String(n).padStart(2, '0');

export function relatorioVirada(viradas: SorteioEspecial[], hoje = new Date()): Blob {
  const r = resumoVirada(viradas);
  const pdf = new Pdf();
  const ultima = viradas[viradas.length - 1];
  let y = 0;

  const cabe = (altura: number) => { if (y + altura > FIM) { pdf.novaPagina(); y = 50; } };
  const titulo = (t: string, junto = 50) => { cabe(junto); pdf.texto(t, M, y, 14, VERDE, true); y += 18; };
  const linha = (t: string) => { cabe(14); pdf.texto(t, M, y, 10, CINZA); y += 14; };
  const bolas = (dezenas: number[], x0: number, cor: Cor) => {
    let x = x0;
    dezenas.forEach((n) => {
      if (x + 24 > LARGURA - M) { x = x0; y += 28; cabe(24); }
      pdf.bola(n, x + 12, y + 8, 12, cor);
      x += 28;
    });
    y += 32;
  };

  pdf.retangulo(0, 0, LARGURA, 84, VERDE);
  pdf.texto('Relatório da Mega da Virada', M, 40, 22, BRANCO, true);
  pdf.texto(`Marjosompe da Sorte. ${viradas.length} edições, da ${viradas[0].nome} à ${ultima.nome}. Feito em ${hoje.toLocaleDateString('pt-BR')}.`, M, 62, 10, BRANCO);

  const top = r.grupos[0];
  const quadros: [string, string][] = [
    [String(viradas.length), 'edições sorteadas'],
    [top ? `${top.vezes} vezes` : '-', 'recorde de uma dezena'],
    [String(r.nunca.length), 'nunca saíram'],
    [`${r.semRepetir} de ${r.comparacoes}`, 'sem repetir a anterior'],
  ];
  const lq = (LARGURA - 2 * M - 30) / 4;
  quadros.forEach(([valor, nome], i) => {
    const x = M + i * (lq + 10);
    pdf.retangulo(x, 100, lq, 52, CLARO);
    pdf.texto(valor, x + 10, 124, 17, ESCURO, true);
    pdf.texto(nome, x + 10, 141, 9, CINZA);
  });
  y = 182;

  titulo('Dezenas mais sorteadas', 60);
  r.grupos.forEach((g) => {
    cabe(28);
    pdf.texto(`${g.vezes} vezes`, M, y + 12, 11, ESCURO, true);
    bolas(g.dezenas, M + 60, VERDE);
  });
  y += 14;
  titulo('Dezenas que saíram só uma vez', 60);
  bolas(r.umaVez, M, CINZA);
  y += 14;
  titulo('Dezenas que nunca saíram na Virada', 60);
  if (r.nunca.length) bolas(r.nunca, M, ESCURO); else linha('Todas as 60 dezenas já saíram.');

  pdf.novaPagina();
  y = 50;
  titulo('Resultados, da edição mais nova para a mais antiga');
  linha('As bolas laranja também tinham saído na Virada anterior.');
  y += 8;
  const cabecalho = () => {
    pdf.retangulo(M, y - 12, LARGURA - 2 * M, 18, CLARO);
    ([['Edição', M + 8], ['Concurso', M + 58], ['Data', M + 116], ['Dezenas', M + 190], ['Repetiu da anterior', M + 372]] as [string, number][])
      .forEach(([t, x]) => pdf.texto(t, x, y, 9, CINZA, true));
    y += 25;
  };
  cabecalho();
  [...r.linhas].reverse().forEach(({ sorteio: s, repetidas }) => {
    if (y + 24 > FIM) { pdf.novaPagina(); y = 50; cabecalho(); }
    pdf.texto(s.nome.replace('Virada ', ''), M + 8, y, 11, ESCURO, true);
    pdf.texto(String(s.numero), M + 58, y, 10, CINZA);
    pdf.texto(s.data, M + 116, y, 10, CINZA);
    s.dezenas.forEach((n, i) => pdf.bola(n, M + 200 + i * 27, y - 4, 10.5, repetidas?.includes(n) ? LARANJA : VERDE));
    pdf.texto(repetidas === null ? 'primeira edição' : repetidas.length ? repetidas.map(dois).join(', ') : 'nenhuma', M + 372, y, 10, repetidas?.length ? LARANJA : CINZA, !!repetidas?.length);
    y += 26;
  });

  y += 14;
  titulo('Repetição de uma Virada para a outra', 90);
  if (r.comparacoes) {
    linha(`Em ${r.semRepetir} de ${r.comparacoes} vezes, nenhuma dezena repetiu na edição seguinte.`);
    linha(`Pela sorte pura, isso aconteceria em cerca de ${Math.round(chance(6, 0) * r.comparacoes)} de ${r.comparacoes} vezes.`);
  }
  y += 6;
  linha('Este relatório é só curiosidade. Cada sorteio começa do zero, e todas as dezenas têm a mesma chance.');

  pdf.rodape(`${SITE_URL.replace(/^https?:\/\//, '')}   Proibido para menores de 18 anos. Jogue com responsabilidade.`, CINZA);
  return pdf.arquivo('Relatório da Mega da Virada');
}
