
import React, { useEffect, useState, useMemo } from 'react';
import { LotteryConfig, Game, LotteryType } from '../types';
import { Sparkles, Save, RotateCcw, LayoutGrid, Wand2, Layers } from 'lucide-react';
import ShareButton from './ShareButton';
import Cartela from './Cartela';
import ExtraPicker from './ExtraPicker';
import { Extra, completarExtra, vezesDosTrevos } from '../lib/extras';
import Desdobrador from './Desdobrador';
import { useSenhaAnalise } from './SenhaAnalise';
import { atualizarEstatisticas, estatisticasSalvas } from '../lib/estatisticas';
import { atualizarResumo, resumoSalvo } from '../lib/estatisticasLoterias';
import { Dezena, tabela } from '../lib/montador';
import { tabelaSimples } from '../lib/melhores';

interface GameGeneratorProps {
  config: LotteryConfig;
  type: LotteryType;
  onSave: (games: Game[]) => void;
  vagas: number;
}

const GameGenerator: React.FC<GameGeneratorProps> = ({ config, onSave, type, vagas }) => {
  const [numDezenas, setNumDezenas] = useState(config.minNumbers);
  const [activeSubTab, setActiveSubTab] = useState<'random' | 'completer' | 'desdobrar'>('random');
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [generatedResult, setGeneratedResult] = useState<number[]>([]);
  const [escolha, setEscolha] = useState<Extra>({}); // trevos ou mês que a pessoa escolheu
  const [extra, setExtra] = useState<Extra>({}); // os do jogo gerado

  // estatísticas para escolher os melhores jogos do desdobramento
  const [estatisticas, setEstatisticas] = useState<Dezena[]>(() => {
    if (type !== 'MEGA_SENA') return tabelaSimples(resumoSalvo(type).contagem);
    const e = estatisticasSalvas();
    return tabela(e.virada, e.normais);
  });
  const desdobrando = activeSubTab === 'desdobrar';
  const senha = useSenhaAnalise(desdobrando && type === 'MEGA_SENA'); // as da Virada só abrem com senha
  useEffect(() => {
    if (!desdobrando) return;
    let ativo = true;
    const busca = type === 'MEGA_SENA'
      ? atualizarEstatisticas().then((e) => tabela(e.virada, e.normais))
      : atualizarResumo(type).then((r) => tabelaSimples(r.contagem));
    busca.then((t) => { if (ativo) setEstatisticas(t); }).catch(() => { /* fica com as guardadas */ });
    return () => { ativo = false; };
  }, [desdobrando, type]);

  const toggleNumber = (n: number) => {
    // depois de completar, tocar em uma dezena do simulador volta para a escolha
    if (generatedResult.length > 0) setGeneratedResult([]);
    if (selectedNumbers.includes(n)) {
      setSelectedNumbers(prev => prev.filter(x => x !== n));
    } else {
      if (selectedNumbers.length < numDezenas) {
        setSelectedNumbers(prev => [...prev, n].sort((a, b) => a - b));
      }
    }
  };

  const applySanityFilter = (current: number[], pool: number[]): number => {
    // Tenta equilibrar par e ímpar
    const evens = current.filter(n => n % 2 === 0).length;
    const odds = current.length - evens;
    const targetEven = Math.floor(numDezenas / 2);
    
    let filteredPool = pool;
    if (evens > targetEven) {
        filteredPool = pool.filter(n => n % 2 !== 0);
    } else if (odds > (numDezenas - targetEven)) {
        filteredPool = pool.filter(n => n % 2 === 0);
    }

    if (filteredPool.length === 0) filteredPool = pool;
    return filteredPool[Math.floor(Math.random() * filteredPool.length)];
  };

  const generateOrComplete = () => {
    let finalNumbers: number[] = [...selectedNumbers];
    const available = Array.from({ length: config.rangeMax }, (_, i) => i + 1)
      .filter(n => !finalNumbers.includes(n));

    while (finalNumbers.length < numDezenas) {
      const pick = applySanityFilter(finalNumbers, available);
      finalNumbers.push(pick);
      const idx = available.indexOf(pick);
      available.splice(idx, 1);
    }

    setGeneratedResult(finalNumbers.sort((a, b) => a - b));
    setExtra(completarExtra(type, escolha));
  };

  const handleSave = () => {
    if (generatedResult.length === 0) return;
    onSave([{
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      lotteryType: type,
      numbers: generatedResult,
      numDezenas,
      timestamp: Date.now(),
      cost: currentPrice,
      ...extra
    }]);
    setGeneratedResult([]);
    setSelectedNumbers([]);
    alert("Jogo salvo no histórico!");
  };

  const currentPrice = (config.prices.find(p => p.numbers === numDezenas)?.price || 0) * vezesDosTrevos(type, escolha.trevos?.length ?? 0);
  const doJogo = generatedResult.length > 0 ? extra : {};

  return (
    <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
      {/* Selector Header */}
      <div className="bg-slate-50 border-b border-slate-200 p-3 sm:p-6 flex flex-col md:flex-row justify-between items-center gap-3 sm:gap-6">
        <div className="flex bg-white p-1 rounded-xl border border-slate-200 shadow-sm w-full md:w-auto">
          <button 
            onClick={() => { setActiveSubTab('random'); setGeneratedResult([]); setSelectedNumbers([]); }}
            className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-2 sm:px-6 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeSubTab === 'random' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Sparkles size={16} className="hidden sm:block" /> Aleatório
          </button>
          <button 
            onClick={() => { setActiveSubTab('completer'); setGeneratedResult([]); setSelectedNumbers([]); }}
            className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-2 sm:px-6 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeSubTab === 'completer' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <LayoutGrid size={16} className="hidden sm:block" /> Completador
          </button>
          <button 
            onClick={() => { setActiveSubTab('desdobrar'); setGeneratedResult([]); setSelectedNumbers([]); }}
            className={`flex-1 md:flex-none flex items-center justify-center gap-1.5 px-2 sm:px-6 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all ${activeSubTab === 'desdobrar' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Layers size={16} className="hidden sm:block" /> Desdobrar
          </button>
        </div>

        {activeSubTab !== 'desdobrar' && <div className="flex items-center gap-4 bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm w-full md:w-auto">
          <label className="text-xs font-black text-slate-400 uppercase">Qtd. Dezenas:</label>
          <select 
            value={numDezenas} 
            onChange={(e) => { setNumDezenas(Number(e.target.value)); setGeneratedResult([]); setSelectedNumbers([]); }}
            className="bg-transparent border-none font-black text-emerald-700 outline-none cursor-pointer text-lg"
          >
            {config.prices.map(p => (
              <option key={p.numbers} value={p.numbers}>{p.numbers} Dezenas</option>
            ))}
          </select>
        </div>}
      </div>

      {activeSubTab === 'desdobrar' ? <Desdobrador config={config} type={type} onSave={onSave} vagas={vagas} estatisticas={estatisticas} senha={type === 'MEGA_SENA' ? senha : undefined} /> : (
      <div className="p-3 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Left: Input/Grid Area */}
        <div className="lg:col-span-7 space-y-6">
          {activeSubTab === 'completer' ? (
            <div className="space-y-4">
              <div className="flex justify-between items-end">
                <h3 className="font-black text-slate-800 flex items-center gap-2">
                  <LayoutGrid className="text-emerald-600" size={20} /> Escolha suas dezenas fixas
                </h3>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">
                  {selectedNumbers.length} / {numDezenas} selecionadas
                </span>
              </div>
              <Cartela type={type} marcadas={generatedResult.length > 0 ? generatedResult : selectedNumbers} fixas={selectedNumbers} onToggle={toggleNumber} cheia={selectedNumbers.length >= numDezenas} {...doJogo} />
              <p className="text-xs text-slate-500 text-center">As dezenas com contorno escuro são as que você escolheu.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="font-black text-slate-800 flex items-center gap-2">
                <Sparkles className="text-emerald-600" size={20} /> Sua cartela
              </h3>
              <Cartela type={type} marcadas={generatedResult} titulo={generatedResult.length > 0 ? undefined : 'Em branco'} {...doJogo} />
              {generatedResult.length === 0 && <p className="text-sm text-slate-600 text-center">Toque em GERAR para o simulador marcar as {numDezenas} dezenas.</p>}
            </div>
          )}
          <ExtraPicker type={type} valor={escolha} mudar={(e) => { setEscolha(e); setGeneratedResult([]); }} />
        </div>

        {/* Right: Preview Area */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <div className="bg-slate-900 rounded-3xl p-6 shadow-xl relative overflow-hidden lg:min-h-[320px] flex flex-col justify-between">
            <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl"></div>
            
            <div className="relative z-10">
              <div className="flex justify-between items-center mb-6">
                <span className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">Resultado da Simulação</span>
                <span className="text-white/40 text-[10px] font-mono">{new Date().toLocaleDateString('pt-BR')}</span>
              </div>

              {generatedResult.length > 0 ? (
                <div className="flex flex-wrap gap-2 justify-center py-4">
                  {generatedResult.map((n, i) => {
                    const isFixed = selectedNumbers.includes(n);
                    return (
                      <div 
                        key={i} 
                        className={`w-10 h-10 flex items-center justify-center rounded-full font-black text-sm shadow-lg border-2 animate-in zoom-in duration-300 ${isFixed ? 'bg-emerald-500 border-emerald-400 text-white' : 'bg-white border-slate-200 text-slate-800'}`}
                        style={{ animationDelay: `${i * 50}ms` }}
                      >
                        {n < 10 ? `0${n}` : n}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-4 lg:py-12 text-slate-400">
                  <Wand2 size={40} className="opacity-20 mb-3" />
                  <p className="text-xs font-bold uppercase tracking-widest opacity-50">Aguardando geração...</p>
                </div>
              )}
            </div>

            <div className="mt-6 pt-6 border-t border-white/10 flex justify-between items-end">
              <div>
                <span className="text-[10px] text-white/40 uppercase font-black block mb-1">Custo Estimado</span>
                <span className="text-2xl font-black text-emerald-400">R$ {currentPrice.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-white/40 uppercase font-black block mb-1">Formato</span>
                <span className="text-xs text-white font-bold">{numDezenas} Dezenas</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={generateOrComplete}
              className="flex items-center justify-center gap-2 bg-emerald-600 text-white py-4 px-6 rounded-2xl font-black hover:bg-emerald-500 transition-all shadow-lg active:scale-95"
            >
              <RotateCcw size={20} /> {generatedResult.length > 0 ? 'RECALCULAR' : activeSubTab === 'completer' ? 'COMPLETAR' : 'GERAR'}
            </button>
            <button 
              onClick={handleSave}
              disabled={generatedResult.length === 0}
              className={`flex items-center justify-center gap-2 py-4 px-6 rounded-2xl font-black transition-all shadow-lg active:scale-95 ${
                generatedResult.length > 0 ? 'bg-slate-800 text-white hover:bg-slate-900' : 'bg-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Save size={20} /> SALVAR
            </button>
          </div>
          {generatedResult.length > 0 && (
            <ShareButton
              games={[{ id: 'novo', lotteryType: type, numbers: generatedResult, numDezenas, timestamp: Date.now(), cost: currentPrice, ...extra }]}
              label="COMPARTILHAR ESTE JOGO"
              className="flex items-center justify-center gap-2 bg-sky-600 text-white py-4 px-6 rounded-2xl font-black hover:bg-sky-700 transition-all shadow-lg active:scale-95"
            />
          )}
        </div>
      </div>
      )}
    </div>
  );
};

export default GameGenerator;
