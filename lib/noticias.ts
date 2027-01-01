// Notícias do app. Cada artigo vem de fontes conferidas e só entra depois de aprovado pelo dono do site.

export type Assunto = 'Loterias e bets' | 'Benefícios e moradia' | 'MEI e CNPJ' | 'Saúde';

export interface Bloco {
  titulo?: string;
  texto?: string[];
  lista?: { nome?: string; texto: string }[];
  tabela?: { colunas: string[]; linhas: string[][] };
}

export interface Noticia {
  slug: string; // endereço do artigo: /?noticia=slug (não mudar depois de publicado)
  capa: { src: string; alt: string }; // imagem 1200x675 em public/capas
  assunto: Assunto;
  titulo: string;
  resumo: string;
  conferido: string; // dd/mm/aaaa em que as fontes foram conferidas
  encerra?: number; // depois disso o artigo mostra que o prazo acabou
  destaqueAte?: number; // até essa hora, fica em primeiro na lista
  avisoEncerrado?: string; // texto do aviso depois do prazo, se o padrão não servir
  blocos: Bloco[];
  links?: { nome: string; url: string }[];
  fontes: { nome: string; url: string }[];
}

export const NOTICIAS: Noticia[] = [
  {
    slug: 'resultado-mega-da-virada-2026',
    capa: { src: '/capas/resultado-mega-da-virada-2026.jpg', alt: 'Cinco amigos comemoram com um bilhete na mão, entre confetes e balões dourados, ao lado do texto Mega da Virada, quase R$ 1 bilhão' },
    assunto: 'Loterias e bets',
    titulo: 'Resultado da Mega da Virada 2026: veja as dezenas, os ganhadores e como receber o prêmio',
    resumo: 'Saíram 05, 15, 35, 49, 54 e 59. Sete apostas acertaram as seis dezenas, e quem fez quadra ou quina também ganhou.',
    conferido: '01/01/2027',
    destaqueAte: Date.UTC(2027, 0, 11, 3, 0), // primeiro da lista até o fim de 10/01/2027
    encerra: Date.UTC(2027, 3, 2, 3, 0), // fim do dia 01/04/2027 em Brasília: 90 dias depois do sorteio
    avisoEncerrado: 'O prazo de 90 dias para receber os prêmios deste sorteio já acabou. O resultado continua aqui para consulta.',
    blocos: [
      {
        texto: ['O sorteio da Mega da Virada foi na manhã desta sexta-feira, 1º de janeiro de 2027, em São Paulo. As dezenas do concurso 3100 são:'],
        lista: [
          { nome: 'Dezenas sorteadas', texto: '05, 15, 35, 49, 54 e 59' },
          { nome: 'Na ordem em que saíram', texto: '49, 35, 54, 59, 15 e 05' },
        ],
      },
      {
        titulo: 'Quanto pagou cada faixa',
        tabela: {
          colunas: ['Acertos', 'Ganhadores', 'Prêmio de cada um'],
          linhas: [
            ['6 (sena)', '7', 'R$ 129.299.651,00'],
            ['5 (quina)', '1.927', 'R$ 20.358,90'],
            ['4 (quadra)', '137.101', 'R$ 408,78'],
          ],
        },
      },
      {
        texto: ['Quem acertou 3 dezenas ou menos não recebe prêmio. A sena pagou R$ 905 milhões no total, abaixo da estimativa de R$ 1 bilhão divulgada antes do sorteio. O valor final depende de quanto é arrecadado com as apostas.'],
      },
      {
        titulo: 'De onde são as sete apostas vencedoras',
        texto: ['Foram uma aposta simples e seis bolões. No bolão, o prêmio é dividido pelas cotas:'],
        tabela: {
          colunas: ['Cidade', 'Aposta', 'Por cota, cerca de'],
          linhas: [
            ['Maceió (AL)', 'Simples', 'R$ 129,3 milhões'],
            ['São João de Meriti (RJ)', 'Bolão de 10 cotas', 'R$ 12,9 milhões'],
            ['São Bernardo do Campo (SP)', 'Bolão de 13 cotas', 'R$ 9,9 milhões'],
            ['Colinas (MA)', 'Bolão de 17 cotas', 'R$ 7,6 milhões'],
            ['Biguaçu (SC)', 'Bolão de 49 cotas', 'R$ 2,6 milhões'],
            ['Fortaleza (CE)', 'Bolão de 100 cotas', 'R$ 1,3 milhão'],
            ['Nova Lima (MG)', 'Bolão de 100 cotas', 'R$ 1,3 milhão'],
          ],
        },
      },
      {
        titulo: 'Acertei. Onde recebo?',
        lista: [
          { nome: 'Quadra de uma aposta simples', texto: 'pode ser paga em uma lotérica ou agência da Caixa' },
          { nome: 'Quina e sena', texto: 'só em agência da Caixa, por causa do valor' },
          { nome: 'Aposta feita no aplicativo ou no portal Loterias Caixa', texto: 'o próprio canal mostra as formas de resgate' },
          { nome: 'Aposta feita no Internet Banking Caixa', texto: 'só em agência, qualquer que seja o valor' },
        ],
      },
      {
        texto: [
          'Na agência, leve um documento original com foto e CPF e o recibo original da aposta. No bolão, cada pessoa apresenta o recibo da sua cota.',
          'Prêmios a partir de R$ 10 mil são pagos em no mínimo 2 dias úteis depois que você apresenta os documentos.',
        ],
      },
      {
        titulo: 'Até quando dá para receber',
        texto: ['O prazo é de 90 dias a partir do sorteio. Pela nossa conta, vai até quinta-feira, 1º de abril de 2027. Depois disso, o direito ao prêmio acaba, e o dinheiro vai para o Fies, o fundo de financiamento estudantil. Não deixe para os últimos dias.'],
      },
      {
        titulo: 'Cuidado com o bilhete e com golpes',
        lista: [
          { texto: 'O recibo de papel vale para quem estiver com ele. Escreva seu nome completo e CPF no verso e guarde bem.' },
          { texto: 'Não publique foto do bilhete premiado.' },
          { texto: 'Desconfie de quem pede taxa, Pix ou senha para liberar prêmio.' },
          { texto: 'Confira o resultado nos canais da Caixa, e não em links recebidos por mensagem.' },
        ],
      },
      {
        titulo: 'Confira os seus jogos neste simulador',
        texto: ['Se você salvou jogos aqui, abra o Histórico e toque em "Corrigir meus jogos". O app traz o resultado e mostra quantas dezenas cada jogo acertou. Jogo salvo aqui não é aposta: só recebe prêmio quem registrou o jogo na lotérica ou nos canais da Caixa.'],
      },
      {
        titulo: 'Próximo sorteio',
        texto: ['A Mega-Sena volta na terça-feira, 05/01/2027, com o concurso 3101. O prêmio estimado é de R$ 3,5 milhões.'],
      },
    ],
    links: [
      { nome: 'Caixa: como receber o prêmio', url: 'https://loterias.caixa.gov.br/Paginas/receba-seu-premio.aspx' },
    ],
    fontes: [
      { nome: 'Caixa: resultado oficial do concurso 3100 (dados)', url: 'https://servicebus2.caixa.gov.br/portaldeloterias/api/megasena/3100' },
      { nome: 'Caixa: como receber o prêmio', url: 'https://loterias.caixa.gov.br/Paginas/receba-seu-premio.aspx' },
      { nome: 'Caixa: regras da Mega-Sena e prazo de 90 dias', url: 'https://loterias.caixa.gov.br/Paginas/Mega-Sena.aspx' },
      { nome: 'Agência Brasil: sete apostas dividem o prêmio', url: 'https://agenciabrasil.ebc.com.br/radioagencia-nacional/geral/audio/2027-01/sete-apostas-vao-dividir-r-905-milhoes-da-mega-da-virada' },
      { nome: 'CNN Brasil: seis bolões e uma aposta simples', url: 'https://www.cnnbrasil.com.br/economia/seu-bolso/loterias/mega-da-virada-2026/' },
      { nome: 'Tribuna do Paraná: cidades e cotas dos bolões', url: 'https://www.tribunapr.com.br/noticias/brasil/quem-ganhou-mega-da-virada-2026-lista-ganhadores/' },
    ],
  },
  {
    slug: 'mega-da-virada-2026-ate-quando-apostar',
    capa: { src: '/capas/mega-da-virada-2026.jpg', alt: 'Mulher sorrindo mostra um volante da Mega da Virada com seis dezenas marcadas' },
    assunto: 'Loterias e bets',
    titulo: 'Mega da Virada 2026: até quando apostar e que horas as lotéricas fecham',
    resumo: 'As apostas vão até as 22h de quinta, 31/12, mas a lotérica pode fechar bem antes. Veja os prazos e o que fazer se ela já estiver fechada.',
    conferido: '30/12/2026',
    encerra: Date.UTC(2027, 0, 1, 14, 0), // sorteio: 01/01/2027 às 11h de Brasília
    avisoEncerrado: 'O sorteio já aconteceu. Veja as dezenas e os ganhadores no artigo "Resultado da Mega da Virada 2026", na lista de notícias.',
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
  {
    slug: 'mei-2027-limite-110-mil-prazo-29-de-janeiro',
    capa: { src: '/capas/mei-2027.jpg', alt: 'Dono de uma pequena loja sorri no balcão, com caderno e calculadora' },
    assunto: 'MEI e CNPJ',
    titulo: 'MEI 2027: limite sobe para R$ 110 mil, e o prazo para entrar ou voltar vai até 29 de janeiro',
    resumo: 'Veja quem continua MEI automaticamente, quem precisa fazer o pedido e quais datas anotar em 2027.',
    conferido: '30/12/2026',
    encerra: Date.UTC(2027, 0, 30, 3, 0), // fim do dia 29/01/2027 em Brasília
    avisoEncerrado: 'O prazo para pedir a entrada ou a volta ao MEI em 2027 já acabou. As outras datas e regras continuam aqui para consulta.',
    blocos: [
      {
        texto: ['A partir de 1º de janeiro de 2027, o MEI pode faturar até R$ 110 mil por ano. O limite de 2026 é de R$ 81 mil. Em 2028, ele sobe de novo, para R$ 140 mil. A mudança está na Lei Complementar nº 238/2026.'],
      },
      {
        titulo: 'O que acontece com você em 2027',
        texto: ['Depende de quanto você faturou em 2026:'],
        tabela: {
          colunas: ['Faturou em 2026', 'O que acontece'],
          linhas: [
            ['Até R$ 97.200', 'Continua MEI automaticamente'],
            ['Mais de R$ 97.200, até R$ 110 mil', 'Precisa fazer o pedido em janeiro'],
            ['Mais de R$ 110 mil', 'Não pode ser MEI em janeiro de 2027'],
          ],
        },
      },
      {
        texto: [
          'Em todos os casos, é preciso cumprir as outras regras do MEI. Se você abriu o MEI durante 2026, os valores são menores, proporcionais aos meses de atividade.',
          'Quem saiu do MEI por passar do limite antigo também pode pedir para voltar, se cumprir as regras novas.',
        ],
      },
      {
        titulo: 'Passou de R$ 81 mil em 2026? Atenção',
        texto: ['O limite novo não vale para o que você faturou em 2026. Mesmo quem continua MEI pode ter imposto a pagar sobre o valor que passou. Acima de R$ 97.200, a cobrança pode ser maior, com juros e multa. Procure um contador ou o Sebrae antes de fazer o pedido.'],
      },
      {
        titulo: 'Como fazer o pedido',
        lista: [
          { texto: 'Entre no Portal do Simples Nacional a partir de 1º de janeiro.' },
          { texto: 'Peça a opção pelo Simei, que é o nome do sistema do MEI. Se você ainda não estiver no Simples Nacional, o sistema cria esse outro pedido sozinho.' },
          { texto: 'Verifique se há dívidas ou pendências e regularize: elas podem fazer o pedido ser negado.' },
          { texto: 'Acompanhe o resultado no mesmo portal.' },
          { texto: 'Não deixe para o último dia: o prazo acaba em 29/01/2027, uma sexta-feira.' },
        ],
      },
      {
        titulo: 'Datas para anotar',
        lista: [
          { nome: '20/01/2027', texto: 'pagar a guia mensal (DAS) de dezembro, mesmo sem ter faturado' },
          { nome: '29/01/2027', texto: 'último dia para pedir a entrada ou a volta ao MEI' },
          { nome: '31/05/2027', texto: 'último dia para entregar a declaração anual (DASN-Simei) com o faturamento de 2026' },
        ],
      },
      {
        titulo: 'Também muda: até dois empregados',
        texto: ['Em 2027, o MEI passa a poder contratar até dois empregados registrados. Hoje, só pode ter um. Cada um deve receber pelo menos o salário mínimo ou o piso da categoria.'],
      },
      {
        titulo: 'Cuidado com golpes',
        texto: ['O pedido é feito no portal oficial. Desconfie de boletos e mensagens que cobram taxa para "manter" ou "renovar" o seu MEI, e não informe sua senha do gov.br a ninguém.'],
      },
    ],
    links: [
      { nome: 'Portal do Simples Nacional', url: 'https://www8.receita.fazenda.gov.br/SimplesNacional/' },
    ],
    fontes: [
      { nome: 'Ministério do Empreendedorismo: prazos de janeiro', url: 'https://www.gov.br/memp/pt-br/assuntos/noticias/meis-e-pequenos-negocios-devem-ficar-atentos-aos-prazos-de-janeiro' },
      { nome: 'Ministério do Empreendedorismo: novo teto do MEI', url: 'https://www.gov.br/memp/pt-br/prospera-mei/teto-do-mei' },
      { nome: 'Receita Federal: opção pelo Simei é em janeiro', url: 'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/setembro/opcao-pelo-simei-permanece-em-janeiro' },
      { nome: 'Receita Federal: roteiro da opção para 2027 (PDF)', url: 'https://www8.receita.fazenda.gov.br/SimplesNacional/Arquivos/manual/Roteiro%20da%20op%C3%A7%C3%A3o%20pelo%20Simles%20Nacional%20para%20o%20ano%20de%202027.pdf' },
      { nome: 'Senior: resumo da Resolução CGSN nº 198/2026', url: 'https://documentacao.senior.com.br/exigenciaslegais/noticias/federal/2026/2026-11-26-simples-nacional-resolucao-cgsn-no-198-2026-comite-gestor-altera-regras-aplicaveis-ao-mei/' },
      { nome: 'Acies Contabilidade: quem passou do limite em 2026', url: 'https://www.blog.aciescontabilidade.com.br/post/mei-faturou-acima-81-mil-2026-resolucao-cgsn-198-continua-mei-2027-limite-110-mil' },
    ],
  },
  {
    slug: 'bolsa-familia-2027-calendario-de-pagamentos',
    capa: { src: '/capas/bolsa-familia-2027.jpg', alt: 'Mulher na cozinha, com o celular na mão, olha um calendário com dias circulados' },
    assunto: 'Benefícios e moradia',
    titulo: 'Bolsa Família 2027: veja o calendário completo e o que muda no pagamento',
    resumo: 'O pagamento passa de 10 para 4 dias úteis por mês. Em janeiro, começa no dia 18. Confira a sua data pelo final do NIS.',
    conferido: '30/12/2026',
    encerra: Date.UTC(2027, 11, 18, 3, 0), // fim do dia 17/12/2027 em Brasília, último pagamento do ano
    avisoEncerrado: 'Os pagamentos deste calendário já terminaram. Procure o calendário do ano atual no site do ministério.',
    blocos: [
      {
        texto: [
          'O Bolsa Família vai ser pago em 4 dias úteis por mês, e não mais em 10. A data continua dependendo do último número do NIS do responsável pela família.',
          'Janeiro e fevereiro são meses de transição, com uma divisão diferente. O modelo definitivo começa em março.',
        ],
      },
      {
        titulo: 'Janeiro e fevereiro de 2027',
        tabela: {
          colunas: ['Final do NIS', 'Janeiro', 'Fevereiro'],
          linhas: [
            ['1', '18/01', '15/02'],
            ['2', '19/01', '16/02'],
            ['3', '20/01', '17/02'],
            ['4, 5, 6, 7, 8, 9 e 0', '21/01', '18/02'],
          ],
        },
      },
      {
        titulo: 'De março a dezembro de 2027',
        texto: ['Procure o final do seu NIS no topo e desça até o mês:'],
        tabela: {
          colunas: ['Mês', '1 e 2', '3, 4 e 5', '6, 7 e 8', '9 e 0'],
          linhas: [
            ['Março', '16/03', '17/03', '18/03', '19/03'],
            ['Abril', '13/04', '14/04', '15/04', '16/04'],
            ['Maio', '18/05', '19/05', '20/05', '21/05'],
            ['Junho', '15/06', '16/06', '17/06', '18/06'],
            ['Julho', '13/07', '14/07', '15/07', '16/07'],
            ['Agosto', '17/08', '18/08', '19/08', '20/08'],
            ['Setembro', '14/09', '15/09', '16/09', '17/09'],
            ['Outubro', '19/10', '20/10', '21/10', '22/10'],
            ['Novembro', '16/11', '17/11', '18/11', '19/11'],
            ['Dezembro', '14/12', '15/12', '16/12', '17/12'],
          ],
        },
      },
      {
        texto: ['A portaria permite que o ministério ajuste o calendário se for necessário. Confirme a data no mês do pagamento.'],
      },
      {
        titulo: 'Precisa se recadastrar por causa da mudança?',
        texto: [
          'As fontes oficiais que consultamos não pedem recadastramento por causa do novo calendário. O que muda é só o dia do pagamento.',
          'Mas o Cadastro Único precisa estar sempre em dia. O ministério orienta atualizar os dados em até 2 anos, para evitar o bloqueio do benefício. A atualização é feita no CRAS ou no posto do Cadastro Único da sua cidade.',
        ],
      },
      {
        titulo: 'Onde receber',
        lista: [
          { texto: 'Pelo aplicativo Caixa Tem, que também permite pagar contas e fazer Pix.' },
          { texto: 'Com o cartão do Bolsa Família, em compras no débito ou para sacar.' },
          { texto: 'Em agências da Caixa, lotéricas, caixas eletrônicos e correspondentes Caixa Aqui.' },
        ],
      },
      {
        titulo: 'Cuidado com golpes',
        lista: [
          { texto: 'Ninguém pode cobrar taxa para liberar o Bolsa Família. Você tem direito ao valor inteiro.' },
          { texto: 'Não informe senha, CPF ou NIS em links recebidos por mensagem.' },
          { texto: 'Este site não consulta nem libera benefícios, e não pede seus dados.' },
        ],
      },
    ],
    links: [
      { nome: 'Bolsa Família no site do ministério', url: 'https://www.gov.br/mds/pt-br/acoes-e-programas/bolsa-familia' },
    ],
    fontes: [
      { nome: 'Ministério do Desenvolvimento Social: novo calendário', url: 'https://www.gov.br/mds/pt-br/noticias-e-conteudos/Noticias/2026/bolsa-familia-tera-calendario-de-pagamentos-concentrado-em-quatro-dias-uteis' },
      { nome: 'Diário Oficial: Portaria MDS nº 1.243/2026', url: 'https://www.in.gov.br/web/dou/-/portaria-mds-n-1.243-de-22-de-dezembro-de-2026-752398766' },
      { nome: 'Ministério do Desenvolvimento Social: pagamentos e benefícios', url: 'https://www.gov.br/mds/pt-br/acoes-e-programas/bolsa-familia/paginas/pagamentos-e-beneficios' },
    ],
  },
];

// artigo pedido no endereço da página, se existir
export function noticiaDoLink(search: string): Noticia | null {
  const slug = new URLSearchParams(search).get('noticia');
  return NOTICIAS.find(n => n.slug === slug) ?? null;
}

export const enderecoDaNoticia = (n: Noticia) => `${window.location.origin}/?noticia=${n.slug}`;
