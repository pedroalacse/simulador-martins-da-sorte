// Relatório em PDF de uma loteria: o mesmo resumo da tela e a contagem de todas as dezenas.
import { AVISO, Folha } from './folha';
import { CINZA, ESCURO, LARANJA, VERDE } from './pdf';
import { Perfil, destaques, frases } from './perfil';

const dois = (n: number) => String(n).padStart(2, '0');

export function relatorioLoteria(nome: string, p: Perfil, ate: number, dataAte: string, hoje = new Date()): Blob {
  const d = destaques(p);
  const f = new Folha(
    `Resumo: ${nome}`,
    `Marjosompe da Sorte. Até o concurso ${ate}, de ${dataAte}. Feito em ${hoje.toLocaleDateString('pt-BR')}.`,
    [
      [p.sorteios.toLocaleString('pt-BR'), 'sorteios contados'],
      [dois(d.mais[0].n), `saiu mais: ${d.mais[0].q} vezes`],
      [dois(d.menos[0].n), `saiu menos: ${d.menos[0].q} vezes`],
      [dois(d.atrasadas[0].n), `${d.atrasadas[0].q} concursos sem sair`],
    ],
  );
  f.titulo('Saem mais');
  f.linha('Embaixo de cada dezena, quantas vezes já saiu.');
  f.bolas(d.mais, VERDE);
  f.y += 12;
  f.titulo('Saem menos');
  f.linha(d.nunca.length ? `Nunca saíram: ${d.nunca.map(dois).join(', ')}.` : 'Todas as dezenas já saíram alguma vez.');
  f.bolas(d.menos, CINZA);
  f.y += 12;
  f.titulo('Há mais tempo sem sair');
  f.linha('Embaixo de cada dezena, há quantos concursos ela não sai.');
  f.bolas(d.atrasadas, LARANJA);
  f.y += 12;
  f.titulo('Para montar o seu jogo');
  f.frases(frases(p));

  f.nova();
  f.titulo('Quantas vezes cada dezena saiu');
  f.bolas(p.contagem.map((q, i) => ({ n: i + 1, q })), ESCURO);
  f.y += 12;
  f.linha(AVISO);
  return f.arquivo();
}
