import React, { useEffect } from 'react';
import { ArrowLeft, ChevronRight, ExternalLink, Newspaper, Share2 } from 'lucide-react';
import { NOTICIAS, Noticia, enderecoDaNoticia } from '../lib/noticias';

interface Props {
  aberta: Noticia | null;
  onAbrir: (n: Noticia | null) => void;
}

const encerrada = (n: Noticia) => n.encerra !== undefined && Date.now() >= n.encerra;

const emDestaque = (n: Noticia) => n.destaqueAte !== undefined && Date.now() < n.destaqueAte;

// destaques em cima; depois, prazo mais próximo primeiro; os encerrados vão para o fim
const ordenadas = () => [...NOTICIAS].sort((a, b) =>
  Number(emDestaque(b)) - Number(emDestaque(a)) || Number(encerrada(a)) - Number(encerrada(b)) || (a.encerra ?? Infinity) - (b.encerra ?? Infinity));

const Etiquetas: React.FC<{ n: Noticia }> = ({ n }) => (
  <div className="flex flex-wrap gap-2 text-xs font-bold">
    <span className="bg-emerald-100 text-emerald-800 px-2.5 py-1 rounded-full">{n.assunto}</span>
    {encerrada(n) && <span className="bg-slate-200 text-slate-700 px-2.5 py-1 rounded-full">Prazo encerrado</span>}
  </div>
);

const LinkExterno: React.FC<{ nome: string; url: string }> = ({ nome, url }) => (
  <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-start gap-1.5 text-emerald-800 underline underline-offset-2 hover:text-emerald-600">
    {nome} <ExternalLink size={14} className="flex-shrink-0 mt-0.5" />
  </a>
);

const Artigo: React.FC<{ n: Noticia; onVoltar: () => void }> = ({ n, onVoltar }) => {
  useEffect(() => {
    const antes = document.title;
    document.title = `${n.titulo} | Marjosompe da Sorte`;
    window.scrollTo(0, 0);
    return () => { document.title = antes; };
  }, [n]);
  return (
    <article className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm p-5 sm:p-8">
      <button onClick={onVoltar} className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-800 hover:text-emerald-600 mb-4 py-1">
        <ArrowLeft size={16} /> Todas as notícias
      </button>
      <figure className="mb-4">
        <img src={n.capa.src} alt={n.capa.alt} width={1200} height={675} className="w-full h-auto rounded-xl bg-slate-100" />
        <figcaption className="text-xs text-slate-600 mt-1">Imagem ilustrativa, criada com inteligência artificial.</figcaption>
      </figure>
      <Etiquetas n={n} />
      <h2 className="text-2xl sm:text-3xl font-black text-slate-900 leading-tight mt-3">{n.titulo}</h2>
      <p className="text-sm text-slate-600 mt-2">Informações conferidas em {n.conferido}</p>
      {encerrada(n) && (
        <p className="mt-4 bg-slate-100 border border-slate-300 rounded-xl p-3 text-sm font-bold text-slate-700">{n.avisoEncerrado ?? 'Este prazo já acabou. O artigo continua aqui só para consulta.'}</p>
      )}
      <div className="mt-5 space-y-6 text-slate-700 leading-relaxed">
        {n.blocos.map((b, i) => (
          <section key={i} className="space-y-3">
            {b.titulo && <h3 className="text-lg font-black text-slate-900">{b.titulo}</h3>}
            {b.texto?.map((t, j) => <p key={j}>{t}</p>)}
            {b.lista && (
              <ul className="list-disc pl-5 space-y-1.5 marker:text-emerald-600">
                {b.lista.map((l, j) => <li key={j}>{l.nome && <strong>{l.nome}: </strong>}{l.texto}</li>)}
              </ul>
            )}
            {b.tabela && (
              <table className={`w-full border-collapse [&_th]:py-2 [&_td]:py-2 ${b.tabela.colunas.length > 3 ? 'text-xs sm:text-sm [&_th]:px-1 [&_td]:px-1 sm:[&_th]:px-2 sm:[&_td]:px-2' : 'text-sm [&_th]:px-2 [&_td]:px-2'}`}>
                <thead>
                  <tr>{b.tabela.colunas.map(c => <th key={c} scope="col" className="bg-emerald-800 text-white font-bold text-left border border-emerald-800">{c}</th>)}</tr>
                </thead>
                <tbody>
                  {b.tabela.linhas.map(l => (
                    <tr key={l[0]} className="even:bg-slate-50">
                      <th scope="row" className="font-bold text-left text-slate-900 border border-slate-200">{l[0]}</th>
                      {l.slice(1).map((c, j) => <td key={j} className="border border-slate-200">{c}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        ))}
      </div>
      {n.links && <p className="mt-5 font-bold">Site oficial: {n.links.map(l => <LinkExterno key={l.url} {...l} />)}</p>}
      <a
        href={`https://wa.me/?text=${encodeURIComponent(`${n.titulo}\n${enderecoDaNoticia(n)}`)}`}
        target="_blank" rel="noopener noreferrer"
        className="mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-600 text-white px-5 py-3 rounded-xl font-black text-sm transition-all"
      >
        <Share2 size={16} /> Compartilhar no WhatsApp
      </a>
      <div className="mt-8 pt-5 border-t border-slate-200 text-sm text-slate-600 space-y-2">
        <h3 className="font-black text-slate-800">Fontes</h3>
        <ul className="space-y-1.5">{n.fontes.map(f => <li key={f.url}><LinkExterno {...f} /></li>)}</ul>
        {n.assunto === 'Loterias e bets' && <p className="pt-2">Loteria é só para maiores de 18 anos. É jogo de azar: jogue com moderação e só o que puder perder.</p>}
        <p>Site independente, sem ligação com a Caixa nem com o governo. Este texto é informativo. Confirme sempre no canal oficial.</p>
      </div>
    </article>
  );
};

const Noticias: React.FC<Props> = ({ aberta, onAbrir }) => {
  if (aberta) return <Artigo n={aberta} onVoltar={() => onAbrir(null)} />;
  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div>
        <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2"><Newspaper className="text-emerald-700" size={26} /> Notícias</h2>
        <p className="text-sm text-slate-600 mt-1">Prazos e novidades explicados de forma simples, com as fontes. Site independente, sem ligação com o governo.</p>
      </div>
      {ordenadas().map(n => (
        <button key={n.slug} onClick={() => onAbrir(n)} className="w-full text-left bg-white border border-slate-200 hover:border-emerald-400 rounded-2xl shadow-sm p-5 transition-all">
          <img src={n.capa.src} alt="" loading="lazy" width={1200} height={675} className="w-full h-auto rounded-xl bg-slate-100 mb-3" />
          <Etiquetas n={n} />
          <h3 className="text-lg font-black text-slate-900 leading-snug mt-2">{n.titulo}</h3>
          <p className="text-sm text-slate-600 mt-1">{n.resumo}</p>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-emerald-800">Ler <ChevronRight size={16} /></span>
        </button>
      ))}
    </div>
  );
};

export default Noticias;
