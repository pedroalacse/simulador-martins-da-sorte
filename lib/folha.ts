// Escreve um relatório de cima para baixo e passa de página quando enche.
import { SITE_URL } from '../constants';
import { ALTURA, BRANCO, CINZA, CLARO, Cor, ESCURO, LARGURA, Pdf, VERDE } from './pdf';
import type { Frase } from './perfil';

export const M = 40; // margem
export const FIM = ALTURA - 60;
const LETRAS = 100; // letras que cabem com folga numa linha de tamanho 10

export class Folha {
  pdf = new Pdf();
  y = 182;

  constructor(private nome: string, subtitulo: string, quadros: [string, string][]) {
    this.pdf.retangulo(0, 0, LARGURA, 84, VERDE);
    this.pdf.texto(nome, M, 40, 22, BRANCO, true);
    this.pdf.texto(subtitulo, M, 62, 10, BRANCO);
    const lado = (LARGURA - 2 * M - 30) / 4;
    quadros.forEach(([valor, texto], i) => {
      const x = M + i * (lado + 10);
      this.pdf.retangulo(x, 100, lado, 52, CLARO);
      this.pdf.texto(valor, x + 10, 124, 17, ESCURO, true);
      this.pdf.texto(texto, x + 10, 141, 9, CINZA);
    });
  }

  nova() { this.pdf.novaPagina(); this.y = 50; }
  cabe(altura: number) { if (this.y + altura > FIM) this.nova(); }

  titulo(t: string, junto = 60) {
    this.cabe(junto);
    this.pdf.texto(t, M, this.y, 14, VERDE, true);
    this.y += 18;
  }

  linha(t: string) {
    let atual = '';
    const sair = () => { this.cabe(14); this.pdf.texto(atual, M, this.y, 10, CINZA); this.y += 14; };
    t.split(' ').forEach((p) => {
      if (atual && atual.length + p.length >= LETRAS) { sair(); atual = p; } else atual = atual ? `${atual} ${p}` : p;
    });
    sair();
  }

  /** Bolas em sequência; com quantidade, ela aparece embaixo de cada uma */
  bolas(itens: { n: number; q?: number }[], cor: Cor, x0 = M) {
    const passo = itens.some((i) => i.q !== undefined) ? 40 : 28;
    let x = x0;
    itens.forEach(({ n, q }) => {
      if (x + 24 > LARGURA - M) { x = x0; this.y += passo; this.cabe(passo); }
      this.pdf.bola(n, x + 12, this.y + 8, 12, cor);
      if (q !== undefined) { const t = String(q); this.pdf.texto(t, x + 12 - t.length * 2.25, this.y + 29, 8, CINZA); }
      x += passo === 40 ? 34 : 28;
    });
    this.y += passo + 4;
  }

  frases(lista: Frase[]) {
    lista.forEach((f) => {
      this.cabe(34);
      this.pdf.texto(f.titulo, M, this.y, 10, ESCURO, true);
      this.y += 13;
      this.linha(f.texto);
      this.y += 5;
    });
  }

  arquivo() {
    this.pdf.rodape(`${SITE_URL.replace(/^https?:\/\//, '')}   Proibido para menores de 18 anos. Jogue com responsabilidade.`, CINZA);
    return this.pdf.arquivo(this.nome);
  }
}

export const AVISO = 'São curiosidades do passado. Cada sorteio começa do zero, e seguir estes números não aumenta a chance de ganhar.';
