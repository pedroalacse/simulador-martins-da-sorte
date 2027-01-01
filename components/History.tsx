
import React, { useEffect, useMemo, useState } from 'react';
import { Game, LotteryType } from '../types';
import { sorteiosPara, conferir, Sorteio } from '../lib/resultados';
import { LOTTERY_CONFIGS } from '../constants';
import { Trash2, Calendar, Hash, Tag, Clock, Wand2, Calculator, CloudMoon, Search, PartyPopper, Heart, Loader2, Share2 } from 'lucide-react';
import ShareButton from './ShareButton';
import Cartela from './Cartela';
import BotoesPdf from './BotoesPdf';
import CorrigirJogos from './CorrigirJogos';
import { textoExtra } from '../lib/extras';
import { pdfDosJogos } from '../lib/pdfJogos';

interface HistoryProps {
  history: Game[];
  onClear: () => void;
  onSupport?: (motivo?: string) => void;
}

const History: React.FC<HistoryProps> = ({ history, onClear, onSupport }) => {
  // ===== Conferidor: resultados oficiais da Caixa =====
  const [sorteios, setSorteios] = useState<Partial<Record<LotteryType, Sorteio[]>>>({});
  const [conferindo, setConferindo] = useState(false);
  const [erro, setErro] = useState('');

  const conferirTudo = async () => {
    setConferindo(true);
    setErro('');
    const tipos = [...new Set(history.map((g) => g.lotteryType))];
    const novo: Partial<Record<LotteryType, Sorteio[]>> = {};
    let falhou = false;
    await Promise.all(tipos.map(async (t) => {
      const maisAntigo = Math.min(...history.filter((g) => g.lotteryType === t).map((g) => g.timestamp));
      try { novo[t] = await sorteiosPara(t, maisAntigo); } catch { falhou = true; }
    }));
    setSorteios(novo);
    if (falhou) setErro('Não consegui buscar alguns resultados na Caixa agora. Tente de novo em alguns minutos.');
    setConferindo(false);
  };

  useEffect(() => { if (history.length > 0) conferirTudo(); }, []); // confere ao abrir o histórico

  const resultados = useMemo(() => {
    const m: Record<string, ReturnType<typeof conferir>> = {};
    history.forEach((g) => { m[g.id] = conferir(g, sorteios[g.lotteryType]); });
    return m;
  }, [history, sorteios]);
  const premiados = history.filter((g) => resultados[g.id]?.premiado);
  const melhor = premiados.sort((a, b) => (resultados[b.id].acertos || 0) - (resultados[a.id].acertos || 0))[0];
  const fmtNum = (n: number) => (n < 10 ? `0${n}` : `${n}`);

  const criarPdf = () => pdfDosJogos(history.map((jogo) => {
    const r = resultados[jogo.id];
    return {
      jogo,
      premiado: !!r?.premiado,
      resultado: r?.status === 'conferido' ? `Concurso ${r.sorteio?.numero} (${r.sorteio?.data}): ${r.detalhe}`
        : r?.status === 'aguardando' ? 'Aguardando o sorteio' : undefined,
    };
  }));

  const getSourceIcon = (source?: string) => {
    switch (source) {
      case 'Sonho': return <CloudMoon size={12} className="text-purple-500" />;
      case 'Orçamento': return <Calculator size={12} className="text-emerald-600" />;
      case 'Compartilhado': return <Share2 size={12} className="text-sky-600" />;
      default: return <Wand2 size={12} className="text-emerald-600" />;
    }
  };

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-8 border-b border-slate-100 flex flex-col sm:flex-row justify-between sm:items-center gap-4 bg-slate-50/50">
        <div className="space-y-1">
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Histórico Recente</h2>
          <p className="text-sm text-slate-400 font-medium">Suas últimas 100 simulações registradas.</p>
        </div>
        {history.length > 0 && (
          <div className="flex flex-col sm:flex-row gap-2">
          <ShareButton games={history} label={history.length === 1 ? 'COMPARTILHAR' : 'COMPARTILHAR TODOS'} />
          <button 
            onClick={onClear}
            className="flex items-center gap-2 bg-red-50 text-red-600 hover:bg-red-100 px-5 py-2.5 rounded-xl font-black transition-all text-xs border border-red-200 shadow-sm"
          >
            <Trash2 size={16} /> LIMPAR TUDO
          </button>
          </div>
        )}
      </div>

      <div className="p-2 md:p-8">
        {history.length > 0 && (
          <div className="mb-6 space-y-4">
            {melhor && (
              <div className="bg-gradient-to-r from-amber-400 to-yellow-300 text-emerald-950 p-6 rounded-2xl shadow-lg flex flex-col md:flex-row items-center gap-4">
                <PartyPopper size={40} className="flex-shrink-0" />
                <div className="flex-grow text-center md:text-left">
                  <h3 className="font-black text-xl">Parabéns! 🎉</h3>
                  <p className="text-sm font-semibold">
                    {premiados.length === 1 ? 'Um jogo seu' : `${premiados.length} jogos seus`} acert{premiados.length === 1 ? 'ou' : 'aram'} uma faixa de prêmio —
                    o melhor teve {resultados[melhor.id].detalhe} na {LOTTERY_CONFIGS[melhor.lotteryType].name} (concurso {resultados[melhor.id].sorteio?.numero}).
                    Confira sempre na lotérica ou no app oficial da Caixa.
                  </p>
                </div>
                {onSupport && (
                  <button
                    onClick={() => onSupport(`Parabéns: ${resultados[melhor.id].detalhe}! Se o simulador te ajudou, considere apoiar o projeto.`)}
                    className="flex items-center gap-2 bg-emerald-800 text-white px-5 py-3 rounded-xl font-black text-sm hover:bg-emerald-900 transition-all whitespace-nowrap"
                  >
                    <Heart size={16} /> APOIAR O PROJETO
                  </button>
                )}
              </div>
            )}
            <CorrigirJogos history={history} />
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-4">
              <p className="text-xs text-slate-500 font-medium">
                Conferimos seus jogos salvos com os <strong>resultados oficiais da Caixa</strong>, no primeiro sorteio depois de cada jogo. Simulações não são apostas: só vale o que for registrado na lotérica ou no app da Caixa.
              </p>
              <button onClick={conferirTudo} disabled={conferindo} className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-xl font-black text-xs hover:bg-emerald-700 transition-all whitespace-nowrap disabled:opacity-60">
                {conferindo ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />} CONFERIR RESULTADOS
              </button>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-200 rounded-2xl p-4">
              <p className="text-sm text-slate-600">Guarde ou imprima os seus jogos em PDF.</p>
              <BotoesPdf criar={criarPdf} nome="meus-jogos-marjosompe.pdf" titulo="Meus jogos" />
            </div>
            {erro && <p className="text-xs text-red-600 font-bold">{erro}</p>}
          </div>
        )}
        {history.length > 0 ? (
          <div className="space-y-4 max-h-[700px] overflow-y-auto pr-2 custom-scrollbar">
            {history.map((game) => {
              const cfg = LOTTERY_CONFIGS[game.lotteryType];
              const d = new Date(game.timestamp);
              
              const datePart = d.toLocaleDateString('pt-BR');
              const timePart = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
              const res = resultados[game.id];
              const sorteadas = [...(res?.sorteio?.dezenas ?? []), ...(res?.sorteio?.dezenas2 ?? [])];
              
              return (
                <div key={game.id} className="group relative flex flex-col lg:flex-row lg:items-center justify-between gap-6 p-6 bg-white hover:bg-slate-50 border border-slate-100 hover:border-emerald-200 rounded-2xl transition-all shadow-sm hover:shadow-md">
                  <div className="flex items-center gap-5">
                    <div className={`${cfg.color} w-2 h-16 rounded-full shadow-lg`}></div>
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <div className={`w-3 h-3 rounded-full ${cfg.color} shadow-sm animate-pulse`}></div>
                        <span className="font-black text-slate-800 tracking-tight text-lg">{cfg.name}</span>
                        <span className="text-[10px] bg-slate-900 text-white px-2 py-0.5 rounded-lg font-black uppercase">{game.numDezenas} DZ</span>
                        {game.source && (
                          <span className={`text-[9px] px-2 py-0.5 rounded-lg font-black uppercase flex items-center gap-1 shadow-sm border ${game.source === 'Sonho' ? 'bg-purple-50 text-purple-600 border-purple-100' : 'bg-emerald-50 text-emerald-600 border-emerald-100'}`}>
                            {getSourceIcon(game.source)} {game.source}
                          </span>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold uppercase tracking-wider">
                        <div className="flex items-center gap-1.5 bg-slate-100 text-slate-600 px-2 py-1 rounded-md border border-slate-200/50">
                          <Calendar size={14} className="text-emerald-600" />
                          <span>{datePart}</span>
                        </div>
                        <div className="flex items-center gap-1.5 bg-slate-100 text-slate-600 px-2 py-1 rounded-md border border-slate-200/50">
                          <Clock size={14} className="text-emerald-600" />
                          <span>às {timePart}</span>
                        </div>
                        <div className="flex items-center gap-1 text-slate-400 opacity-70 ml-1">
                          <Hash size={12} />
                          <span>{game.id}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 lg:items-center max-w-2xl">
                    <div className="flex flex-wrap gap-1.5 lg:justify-center">
                      {game.numbers.map((n, i) => {
                        const acertou = res?.status === 'conferido' && sorteadas.includes(n);
                        return (
                          <span key={i} className={`w-9 h-9 flex items-center justify-center border-2 font-black rounded-xl text-xs shadow-sm transition-colors ${acertou ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-slate-100 text-slate-700 hover:border-emerald-500 hover:text-emerald-700'}`}>
                            {fmtNum(n)}
                          </span>
                        );
                      })}
                    </div>
                    {textoExtra(game) && <span className="text-sm font-bold text-slate-700">{textoExtra(game)}</span>}
                    <details className="w-full sm:w-96">
                      <summary className="cursor-pointer py-1 text-sm font-bold text-emerald-800 lg:text-center">Ver cartela</summary>
                      <div className="mt-2"><Cartela type={game.lotteryType} marcadas={game.numbers} acertos={res?.status === 'conferido' ? sorteadas : undefined} trevos={game.trevos} mes={game.mes} /></div>
                    </details>
                    {res?.status === 'conferido' && (
                      <span className={`text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-lg ${res.premiado ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>
                        Concurso {res.sorteio?.numero} ({res.sorteio?.data}): {res.detalhe}
                        {res.premiado ? (res.valorFaixa ? ` — prêmio R$ ${res.valorFaixa.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} 🎉` : ' — faixa premiada 🎉') : ''}
                      </span>
                    )}
                    {res?.status === 'aguardando' && (
                      <span className="text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-lg bg-blue-50 text-blue-600">
                        Aguardando o próximo sorteio{res.proximaData ? ` (${res.proximaData})` : ''}
                      </span>
                    )}
                  </div>

                  <div className="flex lg:flex-col items-stretch gap-2 lg:w-40">
                  <div className="flex-grow text-right bg-emerald-50 p-3 rounded-2xl border border-emerald-100">
                    <span className="text-[9px] text-emerald-600 block uppercase font-black tracking-widest leading-none mb-1">Investimento</span>
                    <span className="text-lg font-black text-emerald-800">R$ {game.cost.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                  </div>
                  <ShareButton games={[game]} compact />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-24 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 text-center">
            <div className="bg-slate-100 p-6 rounded-full mb-4 shadow-inner">
              <Tag size={40} className="text-slate-300" />
            </div>
            <h4 className="font-black text-slate-700 uppercase tracking-widest">Nada por aqui</h4>
            <p className="text-sm text-slate-400 mt-2 max-w-xs">Gere e salve simulações para vê-las listadas no seu histórico educacional.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;
