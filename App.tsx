
import React, { useState, useEffect } from 'react';
import { LotteryType, Game, User } from './types';
import { LOTTERY_CONFIGS, SUPPORT, FEEDBACK_URL } from './constants';
import { Clover, History as HistoryIcon, LogIn, LogOut, Wallet, Info, Trophy, CloudMoon, ShieldAlert, CheckCircle2, Heart, MessageSquare, PawPrint, BarChart3, Lock, Newspaper } from 'lucide-react';
import GameGenerator from './components/GameGenerator';
import ResumoNoGerador from './components/ResumoNoGerador';
import BudgetPlanner from './components/BudgetPlanner';
import History from './components/History';
import LoginModal from './components/LoginModal';
import DreamGenerator from './components/DreamGenerator';
import SupportModal from './components/SupportModal';
import BichoTable from './components/BichoTable';
import Estatisticas from './components/Estatisticas';
import AvisoVirada from './components/AvisoVirada';
import Noticias from './components/Noticias';
import { Noticia, noticiaDoLink } from './lib/noticias';
import ReceivedGames from './components/ReceivedGames';
import { jogosDoLink, mesmoJogo } from './lib/compartilhar';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'generate' | 'budget' | 'history' | 'dreams' | 'bicho' | 'stats' | 'news'>(() => noticiaDoLink(window.location.search) ? 'news' : 'generate');
  const [noticia, setNoticia] = useState<Noticia | null>(() => noticiaDoLink(window.location.search));
  const [selectedLottery, setSelectedLottery] = useState<LotteryType>('MEGA_SENA');
  const [history, setHistory] = useState<Game[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isAdult, setIsAdult] = useState(false);
  // aparece só no aparelho em que o dono já entrou no painel com a senha
  const [isAdmin] = useState(() => localStorage.getItem('painel_admin') === '1');
  const [support, setSupport] = useState<{ open: boolean; motivo?: string }>({ open: false });
  const openSupport = (motivo?: string) => setSupport({ open: true, motivo });
  const [recebidos, setRecebidos] = useState<Game[]>([]);

  // cada artigo tem endereço próprio (?noticia=...), para compartilhar e para o botão voltar do celular
  const abrirNoticia = (n: Noticia | null) => {
    setNoticia(n);
    window.history.pushState(null, '', n ? `/?noticia=${n.slug}` : '/');
  };
  const abrirNoticias = () => {
    if (noticia) abrirNoticia(null);
    setActiveTab('news');
  };
  useEffect(() => {
    const aoVoltar = () => {
      const n = noticiaDoLink(window.location.search);
      setNoticia(n);
      if (n) setActiveTab('news');
    };
    window.addEventListener('popstate', aoVoltar);
    return () => window.removeEventListener('popstate', aoVoltar);
  }, []);
  // ao sair das notícias, o endereço do artigo não fica na barra
  useEffect(() => {
    if (activeTab !== 'news' && noticia) abrirNoticia(null);
  }, [activeTab]);

  const limparLink = () => {
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  };
  const fecharRecebidos = () => { setRecebidos([]); limparLink(); };
  const salvarRecebidos = () => {
    setHistory(prev => [...recebidos.filter(r => !prev.some(h => mesmoJogo(h, r))), ...prev].slice(0, 100));
    fecharRecebidos();
    setActiveTab('history');
  };

  useEffect(() => {
    // nomes antigos (martins_*) são lidos uma vez para não perder o histórico de quem já usava
    const saved = localStorage.getItem('virada_history') ?? localStorage.getItem('martins_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Error loading history", e);
      }
    }
    const adultStatus = localStorage.getItem('virada_is_adult') ?? localStorage.getItem('martins_is_adult');
    if (adultStatus === 'true') setIsAdult(true);
    // alguém abriu um link de jogos compartilhados
    const jogos = jogosDoLink(window.location.hash);
    if (jogos.length > 0) setRecebidos(jogos);
    else limparLink();
  }, []);

  useEffect(() => {
    localStorage.setItem('virada_history', JSON.stringify(history));
  }, [history]);

  const handleAgeGate = (checked: boolean) => {
    setIsAdult(checked);
    localStorage.setItem('virada_is_adult', String(checked));
  };

  const addGamesToHistory = (newGames: Game[]) => {
    setHistory(prev => [...newGames, ...prev].slice(0, 100));
  };

  const config = LOTTERY_CONFIGS[selectedLottery];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Header */}
      <header className="bg-emerald-800 text-white shadow-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col md:flex-row md:flex-wrap justify-between items-center gap-4 md:gap-y-2">
          <div className="flex items-center gap-3">
            <div className="bg-white p-2 rounded-xl shadow-inner">
              <Clover className="text-emerald-700 w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-black tracking-tight leading-none whitespace-nowrap">MARJOSOMPE DA SORTE</h1>
              <p className="text-[10px] text-emerald-200 uppercase font-bold tracking-widest mt-1">Simulador Educacional • 18+</p>
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto w-full max-w-full pb-2 md:order-last md:flex-wrap md:justify-center md:overflow-visible md:pb-0">
            <button 
              onClick={() => setActiveTab('generate')}
              className={`flex items-center gap-2 px-3 xl:px-2 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'generate' ? 'bg-white text-emerald-800 shadow-md' : 'hover:bg-emerald-700/50'}`}
            >
              <Trophy size={16} /> Gerador
            </button>
            <button 
              onClick={() => setActiveTab('budget')}
              className={`flex items-center gap-2 px-3 xl:px-2 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'budget' ? 'bg-white text-emerald-800 shadow-md' : 'hover:bg-emerald-700/50'}`}
            >
              <Wallet size={16} /> Orçamento
            </button>
            <button 
              onClick={() => setActiveTab('dreams')}
              className={`flex items-center gap-2 px-3 xl:px-2 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'dreams' ? 'bg-white text-emerald-800 shadow-md' : 'hover:bg-emerald-700/50 text-emerald-200'}`}
            >
              <CloudMoon size={16} /> Sonhos da Sorte 🍀
            </button>
            <button 
              onClick={() => setActiveTab('bicho')}
              className={`flex items-center gap-2 px-3 xl:px-2 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'bicho' ? 'bg-white text-emerald-800 shadow-md' : 'hover:bg-emerald-700/50'}`}
            >
              <PawPrint size={16} /> Tabela do Bicho
            </button>
            <button 
              onClick={() => setActiveTab('stats')}
              className={`flex items-center gap-2 px-3 xl:px-2 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'stats' ? 'bg-white text-emerald-800 shadow-md' : 'hover:bg-emerald-700/50'}`}
            >
              <BarChart3 size={16} /> Estatísticas
            </button>
            <button 
              onClick={abrirNoticias}
              className={`flex items-center gap-2 px-3 xl:px-2 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'news' ? 'bg-white text-emerald-800 shadow-md' : 'hover:bg-emerald-700/50'}`}
            >
              <Newspaper size={16} /> Notícias
            </button>
            <button 
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-2 px-3 xl:px-2 py-2 rounded-lg text-sm font-bold transition-all whitespace-nowrap ${activeTab === 'history' ? 'bg-white text-emerald-800 shadow-md' : 'hover:bg-emerald-700/50'}`}
            >
              <HistoryIcon size={16} /> Histórico
            </button>
          </nav>

          <div className="flex items-center gap-2">
            {SUPPORT.pixKey && (
              <button onClick={() => openSupport()} className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 px-3 py-2 rounded-lg font-black text-sm shadow-md transition-all whitespace-nowrap">
                <Heart size={16} /> Apoie
              </button>
            )}
            <div className="hidden md:block">
            {user ? (
              <button onClick={() => setUser(null)} className="p-2 hover:bg-emerald-700 rounded-full transition-colors"><LogOut size={20} /></button>
            ) : (
              <button onClick={() => setIsLoginModalOpen(true)} className="bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg font-bold text-sm shadow-md transition-all">Login</button>
            )}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 py-6">
        {/* Notícias são só leitura e abrem sem o aviso de idade, que aparece até a pessoa confirmar que tem 18 anos */}
        {activeTab === 'news' ? (
          <Noticias aberta={noticia} onAbrir={abrirNoticia} />
        ) : !isAdult ? (
          <div className="max-w-md mx-auto my-6 sm:my-12 bg-white border border-amber-200 rounded-2xl shadow-sm p-5 text-center space-y-3">
            <ShieldAlert className="text-amber-500 mx-auto" size={36} />
            <h2 className="text-lg font-black text-slate-800">Só para maiores de 18 anos</h2>
            <p className="text-sm text-slate-600 leading-snug">
              Simulador educativo: não fazemos apostas nem garantimos prêmios. Loteria é jogo de azar, jogue com moderação.
            </p>
            <label htmlFor="age-gate" className="flex items-center justify-center gap-3 bg-emerald-50 border border-emerald-200 px-4 py-3 rounded-xl cursor-pointer select-none">
              <input
                type="checkbox"
                id="age-gate"
                checked={isAdult}
                onChange={(e) => handleAgeGate(e.target.checked)}
                className="w-5 h-5 accent-emerald-600 cursor-pointer"
              />
              <span className="text-sm font-bold text-slate-700">Sou maior de 18 anos</span>
            </label>
          </div>
        ) : (
          <>
            <AvisoVirada />
            {recebidos.length > 0 && <ReceivedGames games={recebidos} onSave={salvarRecebidos} onClose={fecharRecebidos} />}

            {/* Lottery Selector (só no Gerador e no Orçamento, que usam a loteria escolhida) */}
            {(activeTab === 'generate' || activeTab === 'budget') && <div className="grid grid-cols-2 md:grid-cols-4 gap-2 sm:gap-4 mb-6">
              {(Object.keys(LOTTERY_CONFIGS) as LotteryType[]).map((type) => {
                const cfg = LOTTERY_CONFIGS[type];
                const active = selectedLottery === type;
                return (
                  <button
                    key={type}
                    onClick={() => setSelectedLottery(type)}
                    className={`p-3 sm:p-5 rounded-2xl transition-all border-2 text-left relative overflow-hidden group ${active ? `${cfg.color} text-white border-transparent shadow-xl ring-4 ring-emerald-500/20` : 'bg-white border-slate-200 hover:border-emerald-300 shadow-sm'}`}
                  >
                    <div className="relative z-10">
                      <h4 className="font-black text-lg sm:text-xl tracking-tight">{cfg.name}</h4>
                      <p className={`text-xs font-bold uppercase tracking-widest ${active ? 'text-white/70' : 'text-slate-400'}`}>01 a {cfg.rangeMax}</p>
                    </div>
                    {active && <CheckCircle2 className="absolute right-4 top-1/2 -translate-y-1/2 opacity-20" size={60} />}
                  </button>
                );
              })}
            </div>}

            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
              {activeTab === 'generate' && <ResumoNoGerador key={`resumo-${selectedLottery}`} type={selectedLottery} />}
              {activeTab === 'generate' && <GameGenerator key={selectedLottery} config={config} onSave={addGamesToHistory} type={selectedLottery} vagas={Math.max(0, 100 - history.length)} />}
              {activeTab === 'budget' && <BudgetPlanner config={config} onSave={addGamesToHistory} type={selectedLottery} vagas={Math.max(0, 100 - history.length)} />}
              {activeTab === 'dreams' && <DreamGenerator config={config} onSave={addGamesToHistory} type={selectedLottery} />}
              {activeTab === 'bicho' && <BichoTable />}
              {activeTab === 'stats' && <Estatisticas onSave={addGamesToHistory} vagas={Math.max(0, 100 - history.length)} />}
              {activeTab === 'history' && <History history={history} onClear={() => setHistory([])} onSupport={SUPPORT.pixKey ? openSupport : undefined} />}
            </div>
          </>
        )}
      </main>

      <footer className="bg-slate-900 text-white py-12 border-t border-emerald-900/20 mt-10">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-2 gap-10">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <Clover className="text-emerald-500" />
              <span className="font-black text-xl">MARJOSOMPE DA SORTE</span>
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">
              O simulador Marjosompe da Sorte é uma ferramenta de estudo probabilístico. Nosso objetivo é mostrar o custo real das combinações e ajudar o usuário a organizar seus jogos de forma consciente.
            </p>
            <p className="text-slate-500 text-xs leading-relaxed mt-3">
              Só para maiores de 18 anos. Não fazemos apostas nem garantimos prêmios; doações são voluntárias e não dão vantagem. Loteria é jogo de azar: jogue com moderação e só o que puder perder. Contamos as visitas de forma anônima, com a cidade aproximada, sem guardar nome nem IP.
            </p>
          </div>
          <div className="flex flex-col md:items-end justify-center">
            <p className="text-emerald-500 font-bold mb-2">Simulação Educacional</p>
            <p className="text-slate-500 text-xs">Versão 2.6.0 • Gratuito, mantido por doações voluntárias</p>
            {FEEDBACK_URL && (
              <a href={FEEDBACK_URL} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 bg-slate-700 hover:bg-slate-600 px-4 py-2 rounded-lg font-black text-xs transition-all">
                <MessageSquare size={14} /> DAR OPINIÃO / SUGESTÃO
              </a>
            )}
            {SUPPORT.pixKey && (
              <button onClick={() => openSupport()} className="mt-3 inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 px-4 py-2 rounded-lg font-black text-xs transition-all">
                <Heart size={14} /> APOIE O PROJETO
              </button>
            )}
            <p className="text-slate-600 text-[10px] mt-4 uppercase tracking-widest">© {new Date().getFullYear()} MARJOSOMPE DA SORTE</p>
          </div>
        </div>
      </footer>

      {isAdmin && (
        <button onClick={() => { window.location.hash = 'painel'; }} className="fixed bottom-4 right-4 z-40 flex items-center gap-2 bg-emerald-800 hover:bg-emerald-700 text-white border-2 border-white px-4 py-3 rounded-full font-black text-sm shadow-xl transition-all">
          <Lock size={16} /> Painel
        </button>
      )}
      {support.open && <SupportModal motivo={support.motivo} onClose={() => setSupport({ open: false })} />}
      {isLoginModalOpen && <LoginModal onClose={() => setIsLoginModalOpen(false)} onLogin={(u) => { setUser(u); setIsLoginModalOpen(false); }} />}
    </div>
  );
};

export default App;
