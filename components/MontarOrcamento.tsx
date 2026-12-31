import React, { useEffect, useRef, useState } from 'react';
import { Check, Lock, Save, Shuffle, X } from 'lucide-react';
import { Game, LotteryConfig, LotteryType } from '../types';
import { completarExtra } from '../lib/extras';
import { Combinacao, dentroDeOutro, minimoDezenas, montarCom, sortear } from '../lib/orcamento';
import { Dezena } from '../lib/montador';
import { Base, avaliador } from '../lib/melhores';
import Cartela from './Cartela';
import { FormSenha, SenhaAnalise } from './SenhaAnalise';
import ShareButton from './ShareButton';

const LIMITE = 100; // o Histórico guarda até 100 jogos
const POR_VEZ = 12;
const dois = (n: number) => String(n).padStart(2, '0');
const reais = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const jogos = (n: number) => `${n} ${n === 1 ? 'jogo' : 'jogos'}`;
const botao = 'flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black disabled:opacity-40';

export type BaseEscolhida = Base | 'sem';

interface Props {
  c: Combinacao;
  config: LotteryConfig;
  type: LotteryType;
  vagas: number;
  onSave: (games: Game[]) => void;
  onFechar: () => void;
  /** ficam guardadas fora daqui, para não sumirem quando a pessoa troca de opção */
  dezenas: number[];
  setDezenas: (l: number[]) => void;
  estatisticas: Dezena[];
  base: BaseEscolhida;
  setBase: (b: BaseEscolhida) => void;
  /** as estatísticas da Virada só abrem com a senha */
  senha: SenhaAnalise;
}

/** Depois de escolher como dividir o valor: a pessoa marca as dezenas (ou deixa o app escolher), vê os jogos e salva */
const MontarOrcamento: React.FC<Props> = ({ c, config, type, vagas, onSave, onFechar, dezenas, setDezenas, estatisticas, base: pedida, setBase, senha }) => {
  const [minhas, setMinhas] = useState(true);
  const [prontos, setProntos] = useState<Game[]>([]);
  const [verContagem, setVerContagem] = useState(false);
  const [pedindoSenha, setPedindoSenha] = useState(false);
  const [salvo, setSalvo] = useState(false);
  const [mostrar, setMostrar] = useState(POR_VEZ);
  const topo = useRef<HTMLDivElement>(null);
  const resultado = useRef<HTMLDivElement>(null);
  useEffect(() => { topo.current?.scrollIntoView({ block: 'start' }); }, []);
  useEffect(() => { if (prontos.length) resultado.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, [prontos]);

  const minimo = minimoDezenas(c, config.rangeMax);
  const faltam = Math.max(0, minimo - dezenas.length);
  const limpar = () => { setProntos([]); setSalvo(false); };
  const tocar = (n: number) => {
    setDezenas(dezenas.includes(n) ? dezenas.filter((x) => x !== n) : [...dezenas, n].sort((a, b) => a - b));
    limpar();
  };
  const mega = type === 'MEGA_SENA';
  const trancada = !senha.faixas;
  // nas outras loterias só existe uma estatística; com a Virada trancada, vale a normal
  const base: BaseEscolhida = pedida === 'virada' && (!mega || trancada) ? 'normal' : pedida;
  const mudarBase = (b: BaseEscolhida) => {
    if (b === 'virada' && trancada) { setPedindoSenha(true); return; }
    setPedindoSenha(false);
    setBase(b);
    limpar();
  };
  useEffect(() => { if (pedindoSenha && !trancada) mudarBase('virada'); }, [trancada]); // acertou a senha: já troca
  const nomeBase = base === 'virada' ? 'da Mega da Virada' : mega ? 'da Mega-Sena normal' : `${type === 'DIA_DE_SORTE' ? 'do' : 'da'} ${config.name}`;
  const saidas = estatisticas.map((d) => (base === 'virada' ? d.virada : d.normais));
  const BASES: { id: BaseEscolhida; nome: string }[] = mega
    ? [{ id: 'virada', nome: 'Mega da Virada' }, { id: 'normal', nome: 'Mega-Sena normal' }, { id: 'sem', nome: 'Não usar' }]
    : [{ id: 'normal', nome: `Usar as ${nomeBase}` }, { id: 'sem', nome: 'Não usar' }];

  const criar = () => {
    const usadas = minhas ? dezenas : Array.from({ length: config.rangeMax }, (_, i) => i + 1);
    const feitos = base !== 'sem'
      ? montarCom(c, usadas, (tamanho) => { const avaliar = avaliador(usadas, tamanho, estatisticas, base); return (jogo) => avaliar(jogo).nota; })
      : minhas ? montarCom(c, dezenas) : sortear(c, config.rangeMax);
    setProntos(feitos.map((j) => ({
      id: Math.random().toString(36).slice(2, 11).toUpperCase(),
      lotteryType: type,
      numbers: j.numbers,
      numDezenas: j.numbers.length,
      timestamp: Date.now(),
      cost: j.price,
      ...completarExtra(type),
    })));
    setSalvo(false);
    setMostrar(POR_VEZ);
  };
  const saem = salvo ? 0 : Math.max(0, prontos.length - vagas);
  const dentro = dentroDeOutro(prontos);
  const fora = minhas ? dezenas.filter((n) => !prontos.some((j) => j.numbers.includes(n))) : [];

  return (
    <div ref={topo} className="scroll-mt-44 border-2 border-emerald-600 rounded-2xl p-3 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
        <p className="text-sm text-slate-700">Você escolheu</p>
        <p className="text-lg font-black text-slate-800">{c.partes.map((p) => `${jogos(p.quantos)} com ${p.numbers} dezenas`).join(' + ')}</p>
        <p className="text-sm text-slate-700">Valor: <strong>{reais(c.custo)}</strong></p>
        </div>
        <button type="button" onClick={onFechar} className="flex-shrink-0 flex items-center gap-1 py-2 text-sm font-bold text-emerald-800"><X size={16} /> Fechar</button>
      </div>

      <div role="group" aria-label="Quem escolhe as dezenas" className="mt-4 flex gap-1 bg-slate-100 p-1 rounded-xl max-w-lg">
        {([[true, 'Quero escolher as dezenas'], [false, 'O app escolhe']] as [boolean, string][]).map(([m, nome]) => (
          <button key={nome} type="button" aria-pressed={minhas === m} onClick={() => { setMinhas(m); limpar(); }} className={`flex-1 px-2 py-2.5 rounded-lg text-xs sm:text-sm font-bold ${minhas === m ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-slate-200'}`}>{nome}</button>
        ))}
      </div>

      <div role="group" aria-label="Estatísticas para montar os jogos" className="mt-4 max-w-lg">
        <p className="mb-1 text-sm font-bold text-slate-700">Estatísticas para montar os jogos</p>
        <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
          {BASES.map((b) => (
            <button key={b.id} type="button" aria-pressed={base === b.id} onClick={() => mudarBase(b.id)} className={`flex-1 flex items-center justify-center gap-1 px-2 py-2.5 rounded-lg text-xs sm:text-sm font-bold ${base === b.id ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-slate-200'}`}>{b.id === 'virada' && trancada && <Lock size={13} className="flex-shrink-0" />} {b.nome}</button>
          ))}
        </div>
        {mega && pedindoSenha && trancada && (
          <div className="mt-2 bg-white border border-slate-200 rounded-xl p-3">
            <p className="text-sm text-slate-700">As estatísticas da Mega da Virada só abrem com senha.</p>
            <FormSenha senha={senha} />
          </div>
        )}
        <p className="mt-1 text-xs text-slate-600">{base === 'sem' ? 'Os jogos saem por sorteio, sem olhar o passado.' : `O app dá preferência aos jogos que mais combinam com os sorteios ${nomeBase}. Isso não aumenta a chance de ganhar.`}</p>
      </div>

      {minhas && (
        <div className="mt-4 max-w-md">
          <p className="mb-3 text-sm text-slate-700">Marque pelo menos <strong>{minimo} dezenas</strong>. Os jogos saem só com as que você marcar. Quanto mais você marcar, menos parecidos eles ficam.</p>
          {base !== 'sem' && (
            <label className="mb-2 flex items-center gap-3 py-2 text-sm font-bold text-slate-700 cursor-pointer">
              <input type="checkbox" checked={verContagem} onChange={(e) => setVerContagem(e.target.checked)} className="w-5 h-5 flex-shrink-0 accent-emerald-600" />
              Mostrar quantas vezes cada dezena saiu
            </label>
          )}
          <Cartela type={type} marcadas={dezenas} onToggle={tocar} titulo={`${dezenas.length} marcadas`} {...(verContagem && base !== 'sem' ? { contagem: saidas } : {})} />
          {dezenas.length > 0 && <button type="button" onClick={() => { setDezenas([]); limpar(); }} className="mt-1 py-2 text-sm font-bold text-red-700">Limpar dezenas</button>}
          <p aria-live="polite" className="mt-1 text-sm font-bold text-slate-700">{faltam > 0 ? `${faltam === 1 ? 'Falta' : 'Faltam'} ${faltam} para montar os jogos.` : 'Pronto, já dá para montar. Se quiser, marque mais.'}</p>
        </div>
      )}
      <button type="button" disabled={minhas && faltam > 0} onClick={criar} className={`${botao} mt-4 w-full max-w-md bg-emerald-700 hover:bg-emerald-600 text-white`}>
        <Shuffle size={18} /> {prontos.length ? 'Montar de novo' : c.jogos === 1 ? 'Montar o jogo' : `Montar os ${c.jogos} jogos`}
      </button>

      {prontos.length > 0 && (
        <div ref={resultado} className="scroll-mt-40 mt-6 border-t border-slate-200 pt-6">
          <h3 className="font-black text-slate-800">{prontos.length === 1 ? 'Seu jogo' : `Seus ${prontos.length} jogos`}</h3>
          <p className="mt-1 text-sm text-slate-600">{base === 'sem' ? 'Montados sem usar estatísticas.' : `Montados com as estatísticas ${nomeBase}.`}</p>
          {fora.length > 0 && <p className="mt-1 text-sm text-slate-600">{fora.length === 1 ? 'Ficou de fora' : 'Ficaram de fora'}: {fora.map(dois).join(', ')}.</p>}
          {dentro > 0 && <p className="mt-2 p-3 rounded-lg bg-amber-50 border border-amber-300 text-sm text-amber-900">{dentro === 1 ? 'Um jogo menor ficou inteiro' : `${dentro} jogos menores ficaram inteiros`} dentro de um maior, e isso não aumenta a chance do prêmio principal. Marque mais dezenas para evitar.</p>}
          {saem > 0 && <p className="mt-2 p-3 rounded-lg bg-amber-50 border border-amber-300 text-sm text-amber-900">O Histórico guarda até {LIMITE} jogos. Se você salvar, {saem === 1 ? 'o jogo mais antigo sai' : `os ${saem} jogos mais antigos saem`} para caber.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={salvo} onClick={() => { onSave(prontos); setSalvo(true); }} className={`${botao} bg-slate-800 hover:bg-slate-700 text-white`}>
              {salvo ? <><Check size={16} /> Salvo no Histórico</> : <><Save size={16} /> {saem > 0 ? 'Salvar mesmo assim' : 'Salvar no Histórico'}</>}
            </button>
            {prontos.length <= 20 && <ShareButton games={prontos} label="Compartilhar" />}
          </div>
          <ul className="mt-4 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {prontos.slice(0, mostrar).map((j, i) => (
              <li key={j.id}>
                <Cartela type={type} marcadas={j.numbers} titulo={`Jogo ${i + 1}: ${j.numbers.length} dezenas`} {...(j.trevos ? { trevos: j.trevos } : {})} {...(j.mes ? { mes: j.mes } : {})} />
                <p className="max-w-md mx-auto mt-1 text-sm font-black text-slate-800">{j.numbers.map(dois).join(' ')}</p>
                {base !== 'sem' && <p className="max-w-md mx-auto text-xs text-slate-600">Nos sorteios {nomeBase}, essas dezenas somam {j.numbers.reduce((s, n) => s + (saidas[n - 1] ?? 0), 0).toLocaleString('pt-BR')} saídas.</p>}
              </li>
            ))}
          </ul>
          {mostrar < prontos.length && <button type="button" onClick={() => setMostrar((m) => m + POR_VEZ)} className={`${botao} mt-4 w-full bg-slate-100 hover:bg-slate-200 text-slate-800`}>Mostrar mais ({mostrar} de {prontos.length})</button>}
        </div>
      )}
    </div>
  );
};

export default MontarOrcamento;
