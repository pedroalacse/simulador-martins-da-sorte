import React, { useMemo, useState } from 'react';
import { CheckCheck, ChevronDown, Loader2, PartyPopper } from 'lucide-react';
import { Game, LotteryType } from '../types';
import { LOTTERY_CONFIGS, SITE_URL } from '../constants';
import { buscar, corrigir, nomeDoPremio, SORTEADAS, Sorteio } from '../lib/resultados';
import { MESES, TOTAL_TREVOS, textoExtra } from '../lib/extras';
import Cartela from './Cartela';
import ShareButton from './ShareButton';

const dois = (n: number) => String(n).padStart(2, '0');
const reais = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const botao = (ativo: boolean) => `flex-1 px-2 py-2.5 rounded-lg text-xs sm:text-sm font-bold ${ativo ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-slate-200'}`;
const faltam = (n: number) => (n === 1 ? 'Falta 1 dezena' : `Faltam ${n} dezenas`);
const PRIMEIROS = 10;
const NA_MENSAGEM = 20;

// Corrige todos os jogos salvos de uma loteria com um sorteio: trazido da Caixa ou digitado pela pessoa.
const CorrigirJogos: React.FC<{ history: Game[] }> = ({ history }) => {
  const tipos = useMemo(() => [...new Set<LotteryType>(history.map((g) => g.lotteryType))], [history]);
  const [aberto, setAberto] = useState(false);
  const [escolhida, setEscolhida] = useState<LotteryType | null>(null);
  const tipo: LotteryType = escolhida && tipos.includes(escolhida) ? escolhida : tipos[0] ?? 'MEGA_SENA';
  const [digitar, setDigitar] = useState(false);
  const [concurso, setConcurso] = useState('');
  const [primeiro, setPrimeiro] = useState<number[]>([]);
  const [segundo, setSegundo] = useState<number[]>([]); // Dupla Sena
  const [trevos, setTrevos] = useState<number[]>([]); // +Milionária
  const [mes, setMes] = useState(0); // Dia de Sorte
  const [buscando, setBuscando] = useState(false);
  const [erro, setErro] = useState('');
  const [sorteio, setSorteio] = useState<Sorteio | null>(null);
  const [todos, setTodos] = useState(false);

  const cfg = LOTTERY_CONFIGS[tipo];
  const jogos = history.filter((g) => g.lotteryType === tipo);
  const total = SORTEADAS[tipo];
  const dupla = tipo === 'DUPLA_SENA';
  const comTrevos = tipo === 'MAIS_MILIONARIA';
  const comMes = tipo === 'DIA_DE_SORTE';

  const limpar = () => { setSorteio(null); setErro(''); setTodos(false); };
  const mudarLoteria = (t: LotteryType) => { limpar(); setEscolhida(t); setConcurso(''); setPrimeiro([]); setSegundo([]); setTrevos([]); setMes(0); };
  const trocar = (lista: number[], n: number) => (lista.includes(n) ? lista.filter((x) => x !== n) : [...lista, n].sort((a, b) => a - b));

  const falta = primeiro.length < total ? `${faltam(total - primeiro.length)}${dupla ? ' do 1º sorteio' : ''}.`
    : dupla && segundo.length < total ? `${faltam(total - segundo.length)} do 2º sorteio.`
    : comTrevos && trevos.length < 2 ? 'Marque os 2 trevos sorteados.'
    : comMes && !mes ? 'Escolha o Mês da Sorte sorteado.' : '';

  const trazer = async () => {
    limpar();
    setBuscando(true);
    const n = Number(concurso);
    try {
      const s = await buscar(tipo, n || undefined);
      if (s.dezenas.length !== total || (n && s.numero !== n)) throw new Error('incompleto');
      setSorteio(s);
    } catch {
      setErro(n ? `Não achei o concurso ${n} na Caixa. Confira o número ou digite as dezenas.` : 'Não consegui buscar o resultado na Caixa agora. Tente de novo ou digite as dezenas.');
    }
    setBuscando(false);
  };
  const usarDigitadas = () => {
    limpar();
    setSorteio({ numero: 0, data: '', fechamento: Infinity, dezenas: primeiro, faixas: [], ...(dupla && { dezenas2: segundo }), ...(comTrevos && { trevos }), ...(comMes && { mes }) });
  };

  const corrigidos = useMemo(() => (sorteio ? history.filter((g) => g.lotteryType === tipo).map((jogo) => ({ jogo, ...corrigir(jogo, sorteio) }))
    .sort((a, b) => Number(b.premiado) - Number(a.premiado) || b.valor - a.valor || b.acertos - a.acertos) : []), [sorteio, history, tipo]);
  const premiados = corrigidos.filter((c) => c.premiado);
  const melhor = corrigidos.reduce((m, c) => Math.max(m, c.acertos), 0);
  const porAcertos = [...new Set<number>(corrigidos.map((c) => c.acertos))].sort((a, b) => b - a).map((a) => [a, corrigidos.filter((c) => c.acertos === a).length] as const);
  const somaPremios = premiados.every((c) => c.valor > 0) ? premiados.reduce((s, c) => s + c.valor, 0) : 0;

  const sorteadas = sorteio ? [...sorteio.dezenas, ...(sorteio.dezenas2 ?? [])] : [];
  const nomeSorteio = sorteio?.numero ? `${cfg.name}, concurso ${sorteio.numero} (${sorteio.data})` : `${cfg.name}, dezenas digitadas`;
  const titulo = (c: { acertos: number; premiado: boolean }) => (c.premiado ? nomeDoPremio(tipo, c.acertos) || 'Premiado' : '');
  const linhaSorteio = sorteio ? [
    sorteio.dezenas.map(dois).join(' - '),
    ...(sorteio.dezenas2 ? [`2º sorteio: ${sorteio.dezenas2.map(dois).join(' - ')}`] : []),
    ...(textoExtra({ ...(sorteio.trevos && { trevos: sorteio.trevos }), ...(sorteio.mes && { mes: sorteio.mes }) }) ? [textoExtra({ ...(sorteio.trevos && { trevos: sorteio.trevos }), ...(sorteio.mes && { mes: sorteio.mes }) })] : []),
  ] : [];
  const mensagem = [
    `🍀 *Meus jogos corrigidos*\n${nomeSorteio}\n*Sorteadas:* ${linhaSorteio.join('\n')}`,
    corrigidos.slice(0, NA_MENSAGEM).map((c) => `${c.premiado ? '🎉 ' : ''}${c.jogo.numbers.map((n) => (sorteadas.includes(n) ? `*${dois(n)}*` : dois(n))).join(' ')}${textoExtra(c.jogo) ? ` (${textoExtra(c.jogo)})` : ''}\n${titulo(c) ? `${titulo(c)}: ` : ''}${c.detalhe}${c.valor ? `, ${reais(c.valor)}` : ''}`).join('\n\n'),
    ...(corrigidos.length > NA_MENSAGEM ? [`(+${corrigidos.length - NA_MENSAGEM} jogos não couberam nesta mensagem)`] : []),
    `Simulação: só vale a aposta registrada na Caixa.\n${SITE_URL}`,
  ].join('\n\n');

  return (
    <section aria-label="Corrigir meus jogos" className="border-2 border-emerald-600 rounded-2xl overflow-hidden">
      <button type="button" aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="w-full flex items-center gap-3 p-4 text-left bg-emerald-50 hover:bg-emerald-100">
        <CheckCheck size={24} className="text-emerald-700 flex-shrink-0" />
        <span className="flex-grow">
          <span className="block font-black text-slate-900">Corrigir meus jogos</span>
          <span className="block text-sm text-slate-600">Traga o resultado da Caixa ou digite as dezenas e veja quantas você acertou.</span>
        </span>
        <ChevronDown size={20} className={`text-slate-600 flex-shrink-0 transition-transform ${aberto ? 'rotate-180' : ''}`} />
      </button>

      {aberto && (
        <div className="p-4 space-y-4">
          {tipos.length > 1 && (
            <label className="block max-w-lg text-sm font-bold text-slate-700">Loteria
              <select value={tipo} onChange={(e) => mudarLoteria(e.target.value as LotteryType)} className="mt-1 block w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-base font-bold text-slate-800">
                {tipos.map((t) => <option key={t} value={t}>{LOTTERY_CONFIGS[t].name} ({history.filter((g) => g.lotteryType === t).length})</option>)}
              </select>
            </label>
          )}

          <div role="group" aria-label="De onde vem o resultado" className="flex gap-1 bg-slate-100 p-1 rounded-xl max-w-lg">
            <button type="button" aria-pressed={!digitar} onClick={() => { setDigitar(false); limpar(); }} className={botao(!digitar)}>Trazer da Caixa</button>
            <button type="button" aria-pressed={digitar} onClick={() => { setDigitar(true); limpar(); }} className={botao(digitar)}>Digitar as dezenas</button>
          </div>

          {!digitar ? (
            <div className="max-w-lg space-y-3">
              <label className="block text-sm font-bold text-slate-700">Número do concurso
                <input value={concurso} onChange={(e) => { setConcurso(e.target.value.replace(/\D/g, '').slice(0, 5)); limpar(); }} inputMode="numeric" placeholder="Em branco: o último sorteio" className="mt-1 block w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-base font-medium text-slate-800 placeholder:text-slate-500" />
              </label>
              <button type="button" onClick={trazer} disabled={buscando} className="w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-3 rounded-xl font-black text-sm disabled:opacity-60">
                {buscando && <Loader2 size={16} className="animate-spin" />} {buscando ? 'Buscando na Caixa...' : `Trazer resultado e corrigir ${jogos.length === 1 ? '1 jogo' : `${jogos.length} jogos`}`}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-sm text-slate-700">Toque nas {total} dezenas sorteadas{dupla ? ' no 1º sorteio' : ''}.</p>
              <Cartela type={tipo} marcadas={primeiro} titulo={`${primeiro.length} de ${total}`} cheia={primeiro.length >= total} onToggle={(n) => { setPrimeiro(trocar(primeiro, n)); limpar(); }} />
              {dupla && <>
                <p className="text-sm text-slate-700">Agora, as {total} dezenas do 2º sorteio.</p>
                <Cartela type={tipo} marcadas={segundo} titulo={`${segundo.length} de ${total}`} cheia={segundo.length >= total} onToggle={(n) => { setSegundo(trocar(segundo, n)); limpar(); }} />
              </>}
              {comTrevos && (
                <div role="group" aria-label="Trevos sorteados" className="max-w-md mx-auto">
                  <p className="text-sm font-bold text-slate-700">Trevos sorteados</p>
                  <div className="grid grid-cols-6 gap-1 mt-1">
                    {Array.from({ length: TOTAL_TREVOS }, (_, i) => i + 1).map((t) => (
                      <button key={t} type="button" aria-label={`Trevo ${t}`} aria-pressed={trevos.includes(t)} disabled={trevos.length >= 2 && !trevos.includes(t)} onClick={() => { setTrevos(trocar(trevos, t)); limpar(); }} className={`h-11 rounded-lg border text-sm font-black disabled:opacity-40 ${trevos.includes(t) ? 'bg-indigo-800 border-transparent text-white' : 'bg-white border-slate-300 text-slate-600'}`}>🍀 {t}</button>
                    ))}
                  </div>
                </div>
              )}
              {comMes && (
                <label className="block max-w-md mx-auto text-sm font-bold text-slate-700">Mês da Sorte sorteado
                  <select value={mes} onChange={(e) => { setMes(Number(e.target.value)); limpar(); }} className="mt-1 block w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-base font-bold text-slate-800">
                    <option value={0}>Escolha o mês</option>
                    {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                  </select>
                </label>
              )}
              <div className="max-w-md mx-auto space-y-1">
                <button type="button" onClick={usarDigitadas} disabled={!!falta} className="w-full bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-3 rounded-xl font-black text-sm disabled:opacity-50">Corrigir {jogos.length === 1 ? '1 jogo' : `${jogos.length} jogos`}</button>
                {falta && <p className="text-sm text-slate-600 text-center">{falta}</p>}
              </div>
            </div>
          )}
          {erro && <p role="alert" className="text-sm font-bold text-red-700">{erro}</p>}

          {sorteio && (
            <div aria-live="polite" className="space-y-4 border-t border-slate-200 pt-4">
              <div>
                <h3 className="font-black text-slate-900">{nomeSorteio}</h3>
                {[sorteio.dezenas, ...(sorteio.dezenas2 ? [sorteio.dezenas2] : [])].map((l, i) => (
                  <div key={i} className="mt-2 flex flex-wrap items-center gap-1.5">
                    {sorteio.dezenas2 && <span className="w-full text-sm text-slate-600">{i + 1}º sorteio</span>}
                    {l.map((n) => <span key={n} className="w-9 h-9 flex items-center justify-center rounded-full bg-emerald-700 text-white text-sm font-black">{dois(n)}</span>)}
                  </div>
                ))}
                {linhaSorteio.length > 1 && !sorteio.dezenas2 && <p className="mt-2 text-sm font-bold text-slate-700">{linhaSorteio[1]}</p>}
              </div>

              {premiados.length > 0 ? (
                <div className="bg-amber-300 text-slate-900 rounded-2xl p-4 flex gap-3">
                  <PartyPopper size={28} className="flex-shrink-0" />
                  <div>
                    <p className="text-lg font-black">{premiados.length === 1 ? '1 jogo premiado!' : `${premiados.length} jogos premiados!`}</p>
                    {somaPremios > 0 && <p className="font-bold">Prêmio pelo valor divulgado: {reais(somaPremios)}</p>}
                    <p className="text-sm">Só recebe quem registrou a aposta. Confira o bilhete na lotérica ou no app da Caixa.</p>
                  </div>
                </div>
              ) : (
                <p className="bg-slate-100 rounded-2xl p-4 text-sm text-slate-700"><strong className="text-slate-900">Nenhum jogo premiado desta vez.</strong> O melhor teve {melhor} acerto{melhor === 1 ? '' : 's'}.</p>
              )}

              <ul aria-label="Resumo dos acertos" className="flex flex-wrap gap-2">
                {porAcertos.map(([a, q]) => <li key={a} className="border border-slate-300 rounded-lg px-3 py-1.5 text-sm text-slate-700"><strong>{a} acerto{a === 1 ? '' : 's'}:</strong> {q} jogo{q === 1 ? '' : 's'}</li>)}
              </ul>

              <ol className="space-y-2">
                {(todos ? corrigidos : corrigidos.slice(0, PRIMEIROS)).map((c) => (
                  <li key={c.jogo.id} className={`border rounded-xl p-3 ${c.premiado ? 'border-amber-500 bg-amber-50' : 'border-slate-200'}`}>
                    <div className="flex flex-wrap gap-1">
                      {c.jogo.numbers.map((n) => <span key={n} className={`w-8 h-8 flex items-center justify-center rounded-lg border text-sm font-bold ${sorteadas.includes(n) ? 'bg-emerald-700 border-emerald-700 text-white' : 'bg-white border-slate-200 text-slate-600'}`}>{dois(n)}</span>)}
                    </div>
                    {textoExtra(c.jogo) && <p className="mt-1 text-sm text-slate-700">{textoExtra(c.jogo)}</p>}
                    <p className="mt-2 text-sm text-slate-800"><strong>{titulo(c) && `${titulo(c)}! `}{c.detalhe}</strong>{c.valor > 0 && <strong>, {reais(c.valor)}</strong>}</p>
                    <p className="text-xs text-slate-600">Salvo em {new Date(c.jogo.timestamp).toLocaleDateString('pt-BR')}{c.jogo.timestamp >= sorteio.fechamento && ', depois deste sorteio'}</p>
                  </li>
                ))}
              </ol>
              {corrigidos.length > PRIMEIROS && (
                <button type="button" onClick={() => setTodos(!todos)} className="w-full border border-slate-300 rounded-xl py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50">{todos ? 'Mostrar menos' : `Ver todos os ${corrigidos.length} jogos`}</button>
              )}
              <ShareButton games={jogos} label="ENVIAR RESULTADO" mensagem={mensagem} nota="Dá para mandar para você mesmo e guardar na conversa." />
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default CorrigirJogos;
