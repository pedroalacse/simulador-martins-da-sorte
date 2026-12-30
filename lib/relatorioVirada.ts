// Relatório em PDF da Mega da Virada: mais sorteadas, nunca sorteadas, resultados e repetições entre uma edição e a seguinte.
import { SorteioEspecial, contar } from './estatisticas';
import { chance } from './analiseVirada';
import { AVISO, FIM, Folha, M } from './folha';
import { CINZA, CLARO, ESCURO, LARANJA, LARGURA, VERDE } from './pdf';
import { Frase, Perfil, frases, perfilDe } from './perfil';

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

const dois = (n: number) => String(n).padStart(2, '0');

export const perfilDaVirada = (viradas: SorteioEspecial[]): Perfil => perfilDe(viradas.map((v) => v.dezenas), 60, 6);

/** Se as últimas Viradas não repetiram nada da anterior, conta desde quando */
export function sequenciaSemRepetir(viradas: SorteioEspecial[]): Frase[] {
  const { linhas } = resumoVirada(viradas);
  let i = linhas.length;
  while (i > 1 && linhas[i - 1].repetidas?.length === 0) i--;
  const seguidas = linhas.length - i;
  if (seguidas < 2) return [];
  return [{ titulo: 'Últimas Viradas', texto: `Desde a ${linhas[i].sorteio.nome}, são ${seguidas} edições seguidas sem repetir nenhuma dezena da anterior.` }];
}

export function relatorioVirada(viradas: SorteioEspecial[], hoje = new Date()): Blob {
  const r = resumoVirada(viradas);
  const top = r.grupos[0];
  const f = new Folha(
    'Relatório da Mega da Virada',
    `Marjosompe da Sorte. ${viradas.length} edições, da ${viradas[0].nome} à ${viradas[viradas.length - 1].nome}. Feito em ${hoje.toLocaleDateString('pt-BR')}.`,
    [
      [String(viradas.length), 'edições sorteadas'],
      [top ? `${top.vezes} vezes` : '-', 'recorde de uma dezena'],
      [String(r.nunca.length), 'nunca saíram'],
      [`${r.semRepetir} de ${r.comparacoes}`, 'sem repetir a anterior'],
    ],
  );
  const { pdf } = f;
  const so = (l: number[]) => l.map((n) => ({ n }));

  f.titulo('Dezenas mais sorteadas');
  r.grupos.forEach((g) => {
    f.cabe(28);
    pdf.texto(`${g.vezes} vezes`, M, f.y + 12, 11, ESCURO, true);
    f.bolas(so(g.dezenas), VERDE, M + 60);
  });
  f.y += 14;
  f.titulo('Dezenas que saíram só uma vez');
  f.bolas(so(r.umaVez), CINZA);
  f.y += 14;
  f.titulo('Dezenas que nunca saíram na Virada');
  if (r.nunca.length) f.bolas(so(r.nunca), ESCURO); else f.linha('Todas as 60 dezenas já saíram.');
  f.y += 14;
  f.titulo('Para montar o seu jogo');
  f.frases([...frases(perfilDaVirada(viradas), 'edições'), ...sequenciaSemRepetir(viradas)]);

  f.nova();
  f.titulo('Resultados, da edição mais nova para a mais antiga');
  f.linha('As bolas laranja também tinham saído na Virada anterior.');
  f.y += 8;
  const cabecalho = () => {
    pdf.retangulo(M, f.y - 12, LARGURA - 2 * M, 18, CLARO);
    ([['Edição', M + 8], ['Concurso', M + 58], ['Data', M + 116], ['Dezenas', M + 190], ['Repetiu da anterior', M + 372]] as [string, number][])
      .forEach(([t, x]) => pdf.texto(t, x, f.y, 9, CINZA, true));
    f.y += 25;
  };
  cabecalho();
  [...r.linhas].reverse().forEach(({ sorteio: s, repetidas }) => {
    if (f.y + 24 > FIM) { f.nova(); cabecalho(); }
    pdf.texto(s.nome.replace('Virada ', ''), M + 8, f.y, 11, ESCURO, true);
    pdf.texto(String(s.numero), M + 58, f.y, 10, CINZA);
    pdf.texto(s.data, M + 116, f.y, 10, CINZA);
    s.dezenas.forEach((n, i) => pdf.bola(n, M + 200 + i * 27, f.y - 4, 10.5, repetidas?.includes(n) ? LARANJA : VERDE));
    pdf.texto(repetidas === null ? 'primeira edição' : repetidas.length ? repetidas.map(dois).join(', ') : 'nenhuma', M + 372, f.y, 10, repetidas?.length ? LARANJA : CINZA, !!repetidas?.length);
    f.y += 26;
  });

  f.y += 14;
  f.titulo('Repetição de uma Virada para a outra', 90);
  if (r.comparacoes) {
    f.linha(`Em ${r.semRepetir} de ${r.comparacoes} vezes, nenhuma dezena repetiu na edição seguinte.`);
    f.linha(`Pela sorte pura, isso aconteceria em cerca de ${Math.round(chance(6, 0) * r.comparacoes)} de ${r.comparacoes} vezes.`);
  }
  f.y += 6;
  f.linha(AVISO);
  return f.arquivo();
}
