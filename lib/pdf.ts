// Gerador de PDF bem pequeno (A4, texto, retângulos e bolas), para não precisar de nenhuma biblioteca.
// Medidas em pontos, contando a partir do canto de cima da folha.
export const LARGURA = 595;
export const ALTURA = 842;
export type Cor = [number, number, number]; // 0 a 255

const num = (n: number) => String(Math.round(n * 100) / 100);
const tinta = (c: Cor) => c.map((v) => num(v / 255)).join(' ');
const limpar = (t: string) => t.replace(/[\u2013\u2014]/g, '-').replace(/[^\x20-\x7e\xa0-\xff]/g, '?').replace(/[\\()]/g, '\\$&');

export class Pdf {
  private paginas: string[][] = [[]];
  private get folha() { return this.paginas[this.paginas.length - 1]; }
  get total() { return this.paginas.length; }

  novaPagina() { this.paginas.push([]); }

  retangulo(x: number, y: number, l: number, a: number, cor: Cor) {
    this.folha.push(`${tinta(cor)} rg ${num(x)} ${num(ALTURA - y - a)} ${num(l)} ${num(a)} re f`);
  }

  /** y é a linha de base do texto */
  texto(t: string, x: number, y: number, tamanho: number, cor: Cor, negrito = false, pagina?: number) {
    (pagina === undefined ? this.folha : this.paginas[pagina]).push(
      `BT /${negrito ? 'F2' : 'F1'} ${tamanho} Tf ${tinta(cor)} rg ${num(x)} ${num(ALTURA - y)} Td (${limpar(t)}) Tj ET`
    );
  }

  /** Bola com a dezena no meio; x e y são o centro */
  bola(n: number, x: number, y: number, raio: number, cor: Cor) {
    const Y = ALTURA - y, k = raio * 0.5523, r = raio;
    const p = (a: number, b: number) => `${num(x + a)} ${num(Y + b)}`;
    this.folha.push(`${tinta(cor)} rg ${p(r, 0)} m ${p(r, k)} ${p(k, r)} ${p(0, r)} c ${p(-k, r)} ${p(-r, k)} ${p(-r, 0)} c ${p(-r, -k)} ${p(-k, -r)} ${p(0, -r)} c ${p(k, -r)} ${p(r, -k)} ${p(r, 0)} c f`);
    // na Helvetica em negrito todo algarismo tem 0,556 da altura da letra
    this.texto(String(n).padStart(2, '0'), x - raio * 0.556, y + raio * 0.36, raio, [255, 255, 255], true);
  }

  /** Site, aviso e número da página embaixo de todas as folhas */
  rodape(texto: string, cor: Cor) {
    this.paginas.forEach((_, i) => {
      this.texto(texto, 40, ALTURA - 28, 8, cor, false, i);
      this.texto(`Página ${i + 1} de ${this.total}`, LARGURA - 95, ALTURA - 28, 8, cor, false, i);
    });
  }

  arquivo(titulo: string): Blob {
    const objetos: string[] = [];
    const folhas = this.paginas.map((_, i) => `${6 + i * 2} 0 R`).join(' ');
    objetos.push('<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) >>');
    objetos.push(`<< /Type /Pages /Kids [${folhas}] /Count ${this.total} >>`);
    objetos.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    objetos.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    objetos.push(`<< /Title (${limpar(titulo)}) >>`);
    this.paginas.forEach((linhas, i) => {
      const conteudo = linhas.join('\n');
      objetos.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${LARGURA} ${ALTURA}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${7 + i * 2} 0 R >>`);
      objetos.push(`<< /Length ${conteudo.length} >>\nstream\n${conteudo}\nendstream`);
    });
    let doc = '%PDF-1.4\n';
    const onde = objetos.map((o, i) => { const p = doc.length; doc += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; });
    const fim = doc.length;
    doc += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n${onde.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}`;
    doc += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${fim}\n%%EOF`;
    // cada letra vira um byte: os acentos do português têm o mesmo código no PDF
    return new Blob([Uint8Array.from(doc, (c) => c.charCodeAt(0))], { type: 'application/pdf' });
  }
}

export const VERDE: Cor = [4, 120, 87];
export const ESCURO: Cor = [30, 41, 59];
export const CINZA: Cor = [71, 85, 105];
export const CLARO: Cor = [241, 245, 249];
export const LARANJA: Cor = [180, 83, 9];
export const BRANCO: Cor = [255, 255, 255];
