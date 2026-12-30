import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Lock, RefreshCw, LogOut } from 'lucide-react';

interface Local { pais: string; estado: string; cidade: string; total: number }
interface Dados {
  senhaAnalise: string;
  online: number; onlineLocais: Local[]; visitas: number; pessoas: number; locais: Local[];
  robos: number; locaisRobos: Local[];
  dias: { dia: string; visitas: number }[];
}
const PERIODOS = [['hoje', 'Hoje'], ['7', '7 dias'], ['30', '30 dias'], ['total', 'Tudo']] as const;
const ESTADOS: Record<string, string> = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia', CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo',
  GO: 'Goiás', MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais', PA: 'Pará', PB: 'Paraíba',
  PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí', RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul',
  RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo', SE: 'Sergipe', TO: 'Tocantins',
};
const SENHA = 'painel_senha';
// só faz o botão "Painel" aparecer neste aparelho; quem protege os dados é a senha no servidor
const ADMIN = 'painel_admin';
const voltar = () => { window.location.hash = ''; };

const nomePais = (c: string) => {
  if (!c) return 'Não identificado';
  try { return new Intl.DisplayNames(['pt-BR'], { type: 'region' }).of(c) || c; } catch { return c; }
};
const nomeEstado = (l: Local) => (l.pais === 'BR' && ESTADOS[l.estado]) || l.estado || 'Não identificado';

const cidadeDe = (l: Local) => `${l.cidade || 'Não identificada'}${l.estado ? `, ${l.estado}` : ''}`;
const estadoDe = (l: Local) => (l.pais === 'BR' || !l.pais ? nomeEstado(l) : `${nomeEstado(l)} (${nomePais(l.pais)})`);
const paisDe = (l: Local) => nomePais(l.pais);

function agrupar(locais: Local[], nome: (l: Local) => string) {
  const m = new Map<string, number>();
  locais.forEach((l) => m.set(nome(l), (m.get(nome(l)) || 0) + l.total));
  return [...m].sort((a, b) => b[1] - a[1]);
}

const MarcaR = () => <span title="Robô" aria-label="Robô" className="inline-flex items-center justify-center w-5 h-5 rounded bg-slate-500 text-white text-xs font-black shrink-0">R</span>;

// pessoas primeiro; robôs no fim, marcados com R
const Lista: React.FC<{ titulo: string; itens: [string, number][]; robos?: [string, number][] }> = ({ titulo, itens, robos = [] }) => {
  const todos = [...itens.map((i) => ({ nome: i[0], total: i[1], robo: false })), ...robos.map((i) => ({ nome: i[0], total: i[1], robo: true }))];
  const maior = Math.max(1, ...todos.map((i) => i.total));
  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4">
      <h2 className="font-black text-slate-800 mb-3">{titulo}</h2>
      {todos.length === 0 && <p className="text-sm text-slate-500">Nenhuma visita ainda.</p>}
      <ul className="space-y-2 max-h-80 overflow-y-auto">
        {todos.map(({ nome, total, robo }) => (
          <li key={`${robo}${nome}`} className="text-sm">
            <div className="flex justify-between gap-3"><span className="text-slate-700 flex items-center gap-1.5">{robo && <MarcaR />}{nome}</span><strong className="text-slate-800">{total}</strong></div>
            <div className="h-1.5 bg-slate-100 rounded-full mt-1"><div className={`h-full rounded-full ${robo ? 'bg-slate-400' : 'bg-emerald-600'}`} style={{ width: `${(total / maior) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </section>
  );
};

const Numero: React.FC<{ nome: string; valor: number; vivo?: boolean; robo?: boolean }> = ({ nome, valor, vivo, robo }) => (
  <div className="bg-white border border-slate-200 rounded-2xl p-4">
    <p className="text-xs text-slate-500 flex items-center gap-1.5">{vivo && <span className="w-2 h-2 rounded-full bg-emerald-500" />}{robo && <MarcaR />}{nome}</p>
    <p className="text-3xl font-black text-slate-800">{valor.toLocaleString('pt-BR')}</p>
  </div>
);

const SenhaAnalise: React.FC<{ painel: string; atual: string; mudou: (s: string) => void }> = ({ painel, atual, mudou }) => {
  const [nova, setNova] = useState('');
  const [aviso, setAviso] = useState('');
  const [salvando, setSalvando] = useState(false);
  const salvar = async (valor: string) => {
    setSalvando(true);
    setAviso('');
    try {
      const r = await fetch('/api/painel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ senha: painel, senhaAnalise: valor }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { mudou(d.senhaAnalise); setNova(''); setAviso(valor ? 'Senha salva. Quem usava a antiga precisa da nova.' : 'Pronto, ninguém entra até você criar outra senha.'); }
      else setAviso(d.error || 'Não consegui salvar.');
    } catch { setAviso('Sem conexão. Tente de novo.'); }
    setSalvando(false);
  };
  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-4">
      <h2 className="font-black text-slate-800 flex items-center gap-2"><Lock size={18} className="text-emerald-700" /> Senha das análises da Virada</h2>
      <p className="mt-1 text-sm text-slate-600">{atual ? <>Senha de agora: <strong className="text-lg tracking-widest text-slate-800">{atual}</strong>. Passe para quem você quiser liberar.</> : 'Ainda não há senha: as análises estão fechadas para todo mundo.'}</p>
      <form onSubmit={(e) => { e.preventDefault(); salvar(nova); }} className="mt-3 flex flex-wrap items-end gap-2">
        <label className="text-xs font-bold text-slate-500">{atual ? 'Trocar por' : 'Criar senha'} (4 números)
          <input inputMode="numeric" autoComplete="off" required maxLength={4} pattern="[0-9]{4}" title="4 números" value={nova} onChange={(e) => setNova(e.target.value.replace(/\D/g, '').slice(0, 4))} className="mt-1 block w-36 border border-slate-300 rounded-xl px-3 py-2 text-lg tracking-widest text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500" />
        </label>
        <button disabled={salvando} className="bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-black rounded-xl px-4 py-3 text-sm">Salvar</button>
        {atual && <button type="button" disabled={salvando} onClick={() => salvar('')} className="rounded-xl px-3 py-3 text-sm font-bold text-red-700 hover:bg-red-50">Fechar para todos</button>}
      </form>
      {aviso && <p role="status" className="mt-2 text-sm text-slate-700">{aviso}</p>}
    </section>
  );
};

const Painel: React.FC = () => {
  const [senha, setSenha] = useState(() => sessionStorage.getItem(SENHA) || '');
  const [digitada, setDigitada] = useState('');
  const [periodo, setPeriodo] = useState<string>('hoje');
  const [dados, setDados] = useState<Dados | null>(null);
  const [erro, setErro] = useState('');
  const [carregando, setCarregando] = useState(false);

  const sair = () => { sessionStorage.removeItem(SENHA); localStorage.removeItem(ADMIN); setSenha(''); setDados(null); setErro(''); };

  const carregar = useCallback(async (sinal?: AbortSignal) => {
    if (!senha) return;
    setCarregando(true);
    try {
      const r = await fetch('/api/painel', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ senha, periodo }), signal: sinal,
      });
      const d = await r.json().catch(() => ({}));
      if (sinal?.aborted) return;
      if (!r.ok) {
        setErro(d.error || 'Não consegui abrir o painel.');
        if (r.status === 401 || r.status === 429) { sessionStorage.removeItem(SENHA); setSenha(''); setDados(null); }
      } else { sessionStorage.setItem(SENHA, senha); localStorage.setItem(ADMIN, '1'); setDados(d); setErro(''); }
    } catch {
      if (!sinal?.aborted) setErro('Sem conexão. Tente de novo.');
    }
    if (!sinal?.aborted) setCarregando(false);
  }, [senha, periodo]);

  useEffect(() => {
    const c = new AbortController();
    carregar(c.signal);
    const t = setInterval(() => { if (document.visibilityState === 'visible') carregar(c.signal); }, 30_000);
    return () => { c.abort(); clearInterval(t); };
  }, [carregar]);

  if (!senha) return (
    <main className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <form onSubmit={(e) => { e.preventDefault(); setErro(''); setCarregando(false); setSenha(digitada); setDigitada(''); }} className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-sm space-y-4">
        <h1 className="font-black text-xl text-slate-800 flex items-center gap-2"><Lock size={20} className="text-emerald-700" /> Painel de visitas</h1>
        <label className="block text-sm font-bold text-slate-700">Senha
          <input type="password" required autoComplete="current-password" value={digitada} onChange={(e) => setDigitada(e.target.value)} className="mt-1 w-full border border-slate-300 rounded-xl px-3 py-3 font-normal outline-none focus:ring-2 focus:ring-emerald-500" />
        </label>
        {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
        <button className="w-full bg-emerald-700 hover:bg-emerald-600 text-white font-black rounded-xl py-3">Entrar</button>
        <button type="button" onClick={voltar} className="w-full text-sm font-bold text-slate-600 hover:text-slate-800 py-1">Voltar ao simulador</button>
      </form>
    </main>
  );

  const maiorDia = Math.max(1, ...(dados?.dias.map((d) => d.visitas) || []));
  return (
    <main className="min-h-screen bg-slate-100 p-4">
      <div className="max-w-5xl mx-auto space-y-4">
        <header className="flex items-center justify-between gap-2">
          <h1 className="font-black text-xl text-slate-800">Painel de visitas</h1>
          <div className="flex items-center gap-1">
            <button onClick={voltar} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold hover:bg-slate-200 text-slate-600"><ArrowLeft size={16} /> Simulador</button>
            <button onClick={() => carregar()} aria-label="Atualizar" className="p-2 rounded-lg hover:bg-slate-200 text-slate-600"><RefreshCw size={18} className={carregando ? 'animate-spin' : ''} /></button>
            <button onClick={sair} aria-label="Sair" className="p-2 rounded-lg hover:bg-slate-200 text-slate-600"><LogOut size={18} /></button>
          </div>
        </header>
        {erro && <p role="alert" className="bg-amber-50 border border-amber-200 text-amber-900 text-sm rounded-xl p-3">{erro}</p>}
        <div className="flex gap-1 bg-slate-200 p-1 rounded-xl max-w-md">
          {PERIODOS.map(([id, nome]) => (
            <button key={id} onClick={() => setPeriodo(id)} aria-pressed={periodo === id} className={`flex-1 py-2 rounded-lg text-sm font-bold ${periodo === id ? 'bg-emerald-700 text-white' : 'text-slate-600'}`}>{nome}</button>
          ))}
        </div>
        {dados && (
          <>
            <SenhaAnalise painel={senha} atual={dados.senhaAnalise} mudou={(s) => setDados((d) => d && { ...d, senhaAnalise: s })} />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
              <Numero nome="Online agora" valor={dados.online} vivo />
              <Numero nome="Pessoas" valor={dados.pessoas} />
              <Numero nome="Visitas" valor={dados.visitas} />
              <Numero nome="Robôs" valor={dados.robos} robo />
            </div>
            {dados.online > 0 && <Lista titulo="Quem está online agora" itens={agrupar(dados.onlineLocais, (l) => `${l.cidade || 'Cidade não identificada'}, ${nomeEstado(l)}, ${nomePais(l.pais)}`)} />}
            <section className="bg-white border border-slate-200 rounded-2xl p-4">
              <h2 className="font-black text-slate-800 mb-3">Visitas nos últimos 14 dias</h2>
              <div className="flex items-end gap-1 h-32">
                {dados.dias.map((d) => (
                  <div key={d.dia} className="flex-1 h-full flex flex-col justify-end items-center">
                    <span className="text-[10px] text-slate-600">{d.visitas || ''}</span>
                    <div className="w-full bg-emerald-600 rounded-t" style={{ height: `${(d.visitas / maiorDia) * 75}%`, minHeight: 2 }} />
                    <span className="text-[10px] text-slate-500 mt-1">{d.dia.slice(8)}</span>
                  </div>
                ))}
              </div>
            </section>
            <div className="grid md:grid-cols-3 gap-4">
              <Lista titulo="Cidades" itens={agrupar(dados.locais, cidadeDe)} robos={agrupar(dados.locaisRobos, cidadeDe)} />
              <Lista titulo="Estados" itens={agrupar(dados.locais, estadoDe)} robos={agrupar(dados.locaisRobos, estadoDe)} />
              <Lista titulo="Países" itens={agrupar(dados.locais, paisDe)} robos={agrupar(dados.locaisRobos, paisDe)} />
            </div>
            <p className="text-xs text-slate-500">A cidade é aproximada: no 4G/5G costuma aparecer a cidade da operadora. Atualiza sozinho a cada 30 segundos. <strong>R</strong> = robô (Google, Vercel e outros): não entra em pessoas, visitas nem online. Robôs que se disfarçam de pessoa podem escapar.</p>
          </>
        )}
      </div>
    </main>
  );
};

export default Painel;
