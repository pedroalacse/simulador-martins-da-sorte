// Notícias do app. Cada artigo vem de fontes conferidas e só entra depois de aprovado pelo dono do site.

export type Assunto = 'Loterias e bets' | 'Benefícios e moradia' | 'MEI e CNPJ' | 'Saúde';

export interface Bloco {
  titulo?: string;
  texto?: string[];
  lista?: { nome?: string; texto: string }[];
}

export interface Noticia {
  slug: string; // endereço do artigo: /?noticia=slug (não mudar depois de publicado)
  assunto: Assunto;
  titulo: string;
  resumo: string;
  conferido: string; // dd/mm/aaaa em que as fontes foram conferidas
  encerra?: number; // depois disso o artigo mostra que o prazo acabou
  blocos: Bloco[];
  links?: { nome: string; url: string }[];
  fontes: { nome: string; url: string }[];
}

export const NOTICIAS: Noticia[] = [
  {
    slug: 'mega-da-virada-2026-ate-quando-apostar',
    assunto: 'Loterias e bets',
    titulo: 'Mega da Virada 2026: até quando apostar e que horas as lotéricas fecham',
    resumo: 'As apostas vão até as 22h de quinta, 31/12, mas a lotérica pode fechar bem antes. Veja os prazos e o que fazer se ela já estiver fechada.',
    conferido: '30/12/2026',
    encerra: Date.UTC(2027, 0, 1, 14, 0), // sorteio: 01/01/2027 às 11h de Brasília
    blocos: [
      {
        texto: ['O sorteio da Mega da Virada mudou de dia. Neste ano, ele será na manhã de 1º de janeiro, e não na noite do dia 31. O prazo para apostar continua no último dia do ano.'],
        lista: [
          { nome: 'Apostas', texto: 'até quinta-feira, 31/12/2026, às 22h' },
          { nome: 'Bolão Caixa pela internet', texto: 'até sexta-feira, 01/01/2027, às 9h, enquanto houver cotas' },
          { nome: 'Sorteio', texto: 'sexta-feira, 01/01/2027, às 11h, em São Paulo (concurso 3100)' },
        ],
      },
      {
        titulo: 'Que horas as lotéricas fecham no dia 31?',
        texto: [
          'Não existe um horário único. As 22h são o limite do sistema da Caixa para registrar apostas, e não o horário de funcionamento das lojas. Cada lotérica define o seu, e muitas podem fechar mais cedo na véspera de Ano-Novo.',
          'As lotéricas de shopping e de supermercado costumam fechar junto com o prédio.',
        ],
      },
      {
        titulo: 'Como saber o horário da sua lotérica',
        lista: [
          { texto: 'Ligue ou passe lá antes e pergunte até que horas vão atender no dia 31.' },
          { texto: 'Se ela fica em shopping ou supermercado, confira também o horário do prédio.' },
          { texto: 'Não confie só no horário que aparece em mapas e buscas: ele pode não estar atualizado para o feriado.' },
          { texto: 'Prefira ir pela manhã e conte com fila.' },
        ],
      },
      {
        titulo: 'A lotérica já fechou. E agora?',
        texto: ['Até as 22h do dia 31, ainda dá para apostar pela internet, nos canais da Caixa:'],
        lista: [
          { nome: 'Aplicativo Loterias Caixa', texto: 'precisa de cadastro com CPF' },
          { nome: 'Portal Loterias Caixa', texto: 'mesmo cadastro do aplicativo' },
          { nome: 'Internet Banking Caixa', texto: 'para quem tem conta na Caixa' },
        ],
      },
      {
        titulo: 'Atenção ao fuso horário',
        texto: ['Todos os horários deste artigo são de Brasília. Em Mato Grosso e Mato Grosso do Sul, por exemplo, as apostas fecham às 21h no horário local, e o sorteio é às 10h.'],
      },
      {
        titulo: 'Quanto custa e o que acontece se ninguém acertar',
        texto: ['O jogo simples, com 6 dezenas, custa R$ 6,00. O prêmio estimado é de R$ 1 bilhão e não acumula: se ninguém acertar as 6 dezenas, ele é dividido entre quem acertar 5.'],
      },
      {
        titulo: 'Cuidados para não ter problema',
        lista: [
          { texto: 'Confira no recibo as dezenas e o número do concurso: 3100.' },
          { texto: 'Guarde o recibo original e escreva seu nome completo e CPF no verso.' },
          { texto: 'Na internet, digite você mesmo o endereço da Caixa. Desconfie de links recebidos por mensagem.' },
          { texto: 'Jogo salvo neste simulador não é aposta. Ele só vale se for registrado na lotérica ou nos canais da Caixa.' },
        ],
      },
    ],
    links: [
      { nome: 'Portal Loterias Caixa', url: 'https://www.loteriasonline.caixa.gov.br/' },
    ],
    fontes: [
      { nome: 'Caixa: prazo das apostas e horário do sorteio', url: 'https://caixanoticias.caixa.gov.br/Paginas/Not%C3%ADcias/2026/12-DEZEMBRO/Conta-a%C3%AD,-IA-quais-s%C3%A3o-os-n%C3%BAmeros-da-Mega-da-Virada-2026.aspx' },
      { nome: 'Caixa: como funciona o Bolão', url: 'https://caixanoticias.caixa.gov.br/Paginas/Not%C3%ADcias/2026/12-DEZEMBRO/Mega-da-Virada-2026-saiba-como-funciona-o-Bolao-Caixa-.aspx' },
      { nome: 'Agência Brasil: Mega da Virada', url: 'https://agenciabrasil.ebc.com.br/geral/noticia/2026-12/venda-exclusiva-para-o-premio-de-r-1-bi-da-mega-da-virada-comeca-hoje' },
      { nome: 'ND Mais: funcionamento das lotéricas no dia 31', url: 'https://ndmais.com.br/cidadania/31-de-dezembro-dia-util-quando-bancos-correios-atendem/' },
      { nome: 'PiraNOT: prazos e cuidados com o recibo', url: 'https://www.piranot.com.br/2026/12/29/noticias/economia/loteria/mega-sena/ate-que-horas-apostar-mega-da-virada-2026/' },
      { nome: 'Correio do Estado: horário em Mato Grosso do Sul', url: 'https://correiodoestado.com.br/economia/2026/12/06/mega-da-virada-2026-horario-premio-e-como-apostar.html' },
    ],
  },
];

// artigo pedido no endereço da página, se existir
export function noticiaDoLink(search: string): Noticia | null {
  const slug = new URLSearchParams(search).get('noticia');
  return NOTICIAS.find(n => n.slug === slug) ?? null;
}

export const enderecoDaNoticia = (n: Noticia) => `${window.location.origin}/?noticia=${n.slug}`;
