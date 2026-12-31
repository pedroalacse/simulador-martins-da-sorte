import React, { useEffect, useMemo, useState } from 'react';
import { Check, Download, Lock, Save, Shuffle, Trophy } from 'lucide-react';
import { Game, LotteryConfig, LotteryType } from '../types';
import { combinacoes, jogoNumero, separar } from '../lib/desdobrar';
import { Extra, completarExtra, textoExtra, vezesDosTrevos } from '../lib/extras';
import { Dezena } from '../lib/montador';
import { Base, Melhor, maiorRepeticao, mascara, melhoresJogos } from '../lib/melhores';
import Cartela from './Cartela';
import ExtraPicker from './ExtraPicker';
import ShareButton from './ShareButton';
import { Escolha, FILTROS, Filtro, ORDENS, Ordem, ordenarDezenas } from './OrdemDezenas';
import { FormSenha, SenhaAnalise } from './SenhaAnalise';

const MAX_DEZENAS = 20; // no modo "todos os jogos"
const POR_VEZ = 12;
const MAX_MELHORES = 100; // o que cabe no Histórico
const dois = (n: number) => String(n).padStart(2, '0');
const reais = (v: number) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;
const num = (v: number) => v.toLocaleString('pt-BR');
type Modo = 'todos' | 'separados';
// em quantos jogos podem aparecer as mesmas dezenas, menos uma
const LIMITES: { id: number; nome: string }[] = [
  { id: 0, nome: 'Tanto faz' },
  { id: 2, nome: 'Até 2 jogos' },
  { id: 1, nome: 'Só 1 jogo' },
];
const BASES: { id: Base; nome: string }[] = [
  { id: 'virada', nome: 'Mega da Virada' },
  { id: 'normal', nome: 'Mega-Sena normal' },
];

interface Props {
  config: LotteryConfig;
  type: LotteryType;
  onSave: (games: Game[]) => void;
  /** quantos jogos ainda cabem no Histórico sem apagar os antigos */
  vagas: number;
  /** estatísticas da loteria: mostra as contagens no volante e libera a escolha dos melhores jogos */
  estatisticas?: Dezena[];
  /** quando vem, as estatísticas da Virada só abrem com a senha */
  senha?: SenhaAnalise;
}

const Desdobrador: React.FC<Props> = ({ config, type, onSave, vagas, estatisticas, senha }) => {
  const [dezenas, setDezenas] = useState<number[]>([]);
  const [tamanho, setTamanho] = useState(config.minNumbers);
  const [modo, setModo] = useState<Modo>('todos');
  const [mistura, setMistura] = useState(0);
  const [mostrar, setMostrar] = useState(0); // 0 = ainda não criou
  const [escolha, setEscolha] = useState<Extra>({}); // trevos ou mês que a pessoa escolheu
  const [extra, setExtra] = useState<Extra>({}); // os dos jogos criados
  const [salvos, setSalvos] = useState<Set<number>>(new Set());

  const [quantos, setQuantos] = useState('10');
  const [pedidos, setPedidos] = useState(0); // quantos melhores a pessoa pediu: com limite, podem caber menos
  const [limiteIguais, setLimiteIguais] = useState(0);
  const [base, setBase] = useState<Base>(type === 'MEGA_SENA' && !senha ? 'virada' : 'normal'); // só a Mega-Sena tem as duas
  const [verContagem, setVerContagem] = useState(false);
  const [filtro, setFiltro] = useState<Filtro>('todas');
  const [ordem, setOrdem] = useState<Ordem>('numero');
  const [pedindoSenha, setPedindoSenha] = useState(''); // em qual dos dois lugares a pessoa tocou
  const viradaTrancada = !!senha && !senha.faixas;
  const [melhores, setMelhores] = useState<Melhor[] | null>(null); // null = mostrando todos

  const contagem = useMemo(() => estatisticas?.map((d) => (base === 'virada' ? d.virada : d.normais)), [estatisticas, base]);
  const noVolante = useMemo(() => (contagem && verContagem ? ordenarDezenas(contagem, filtro, ordem).map((d) => d.n) : undefined), [contagem, verContagem, filtro, ordem]);
  const escondidas = noVolante ? dezenas.filter((n) => !noVolante.includes(n)) : [];
  const nomeBase = type === 'MEGA_SENA' ? BASES.find((b) => b.id === base)!.nome : config.name;
  const artigo = type === 'DIA_DE_SORTE' ? 'o' : 'a';
  const daBase = `d${artigo} ${nomeBase}`;
  const separados = useMemo(() => separar(dezenas, tamanho), [dezenas, tamanho, mistura]);
  const limite = modo === 'todos' ? MAX_DEZENAS : config.rangeMax;
  const total = modo === 'todos' ? combinacoes(dezenas.length, tamanho) : separados.jogos.length;
  const vezes = vezesDosTrevos(type, escolha.trevos?.length ?? 0);
  const preco = config.prices.find((p) => p.numbers === tamanho)!.price * vezes;
  // com os melhores escolhidos, a lista passa a ter só eles
  const qtd = melhores ? melhores.length : total;
  const jogo = (i: number) => (modo === 'todos' ? jogoNumero(dezenas, tamanho, melhores ? melhores[i].indice : i) : separados.jogos[i]);
  const passou = dezenas.length > limite;
  const pronto = total > 0 && !passou;
  // um jogo só, com todas as dezenas, cobre o mesmo que todos os jogos do tamanho mínimo
  const unico = modo === 'todos' && tamanho === config.minNumbers && total > 1
    ? config.prices.find((p) => p.numbers === dezenas.length) : undefined;

  const recomecar = () => { setMostrar(0); setSalvos(new Set()); setMelhores(null); };
  const nQuantos = Number(quantos);
  const quantosOk = nQuantos >= 1 && nQuantos < total && nQuantos <= MAX_MELHORES;
  const escolherMelhores = (b = base, q = nQuantos, l = limiteIguais) => { setPedidos(q); setMelhores(melhoresJogos(dezenas, tamanho, q, estatisticas!, b, l)); setSalvos(new Set()); setMostrar(POR_VEZ); };
  // trocar a estatística com os melhores na tela já escolhe de novo, na mesma quantidade
  const mudarBase = (b: Base) => { setPedindoSenha(''); setBase(b); if (melhores && b !== base) escolherMelhores(b, pedidos); };
  const mudarLimite = (l: number) => { setLimiteIguais(l); if (melhores && l !== limiteIguais) escolherMelhores(base, pedidos, l); };
  const iguais = tamanho - 1;
  const grupo = iguais === 5 ? 'a mesma quina' : iguais === 4 ? 'a mesma quadra' : `as mesmas ${iguais} dezenas`;
  const repeticao = useMemo(() => (melhores ? maiorRepeticao(melhores.map((m) => mascara(dezenas, jogoNumero(dezenas, tamanho, m.indice)))) : 0), [melhores]);
  useEffect(() => { if (pedindoSenha && !viradaTrancada) mudarBase('virada'); }, [viradaTrancada]); // acertou a senha: já troca
  const verTodos = () => { setMelhores(null); setSalvos(new Set()); setMostrar(POR_VEZ); };
  const foraDosMelhores = melhores ? dezenas.filter((n) => !melhores.some((_, i) => jogo(i).includes(n))) : [];
  const tocar = (n: number) => {
    setDezenas((d) => (d.includes(n) ? d.filter((x) => x !== n) : [...d, n].sort((a, b) => a - b)));
    recomecar();
  };
  const paraSalvar = (i: number): Game => ({
    id: Math.random().toString(36).slice(2, 11).toUpperCase(),
    lotteryType: type,
    numbers: jogo(i),
    numDezenas: tamanho,
    timestamp: Date.now(),
    cost: preco,
    source: melhores ? 'Melhores' : 'Desdobramento',
    ...extra,
  });
  const salvar = (indices: number[]) => {
    onSave(indices.map(paraSalvar));
    setSalvos((s) => new Set([...s, ...indices]));
  };
  const faltamSalvar = pronto && qtd <= 100 ? Array.from({ length: qtd }, (_, i) => i).filter((i) => !salvos.has(i)) : [];
  const baixar = () => {
    const linhas = [`${config.name}: ${melhores ? `os ${num(qtd)} melhores jogos pelas estatísticas ${daBase}, de ${num(total)},` : `${num(total)} jogos`} de ${tamanho} dezenas`, `Dezenas escolhidas: ${dezenas.map(dois).join(' ')}`, `Valor total: ${reais(qtd * preco)}`, ...(textoExtra(extra) ? [`${textoExtra(extra)} (em todos os jogos)`] : []), ''];
    for (let i = 0; i < qtd; i++) linhas.push(`Jogo ${i + 1}: ${jogo(i).map(dois).join(' ')}`);
    const url = URL.createObjectURL(new Blob(['\ufeff' + linhas.join('\r\n')], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jogos-marjosompe.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const botao = 'flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black disabled:opacity-40';

  const escolhaBase = (titulo: string) => type === 'MEGA_SENA' && (
    <div role="group" aria-label={titulo} className="mt-3">
      <p className="mb-1 text-sm font-bold text-slate-700">{titulo}</p>
      <div className="flex gap-1 bg-slate-100 border border-slate-200 p-1 rounded-xl">
        {BASES.map((b) => (
          <button key={b.id} type="button" aria-pressed={base === b.id} onClick={() => (b.id === 'virada' && viradaTrancada ? setPedindoSenha(titulo) : mudarBase(b.id))} className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-2.5 rounded-lg text-xs sm:text-sm font-bold ${base === b.id ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-slate-200'}`}>{b.id === 'virada' && viradaTrancada && <Lock size={14} className="flex-shrink-0" aria-label="Com senha" />}{b.nome}</button>
        ))}
      </div>
      {viradaTrancada && pedindoSenha === titulo && senha && (
        <div className="mt-2 bg-white border border-slate-200 rounded-xl p-3">
          <p className="text-sm text-slate-700">As estatísticas da Mega da Virada só abrem com senha.</p>
          <FormSenha senha={senha} />
        </div>
      )}
    </div>
  );

  return (
    <div className="p-3 sm:p-8 space-y-6">
      <div className="grid lg:grid-cols-2 gap-6 items-start">
        <div>
          <h3 className="font-black text-slate-800">Marque as suas dezenas</h3>
          <p className="mt-1 mb-3 text-sm text-slate-600">O simulador monta os jogos usando só as que você marcar.</p>
          {contagem && (
            <div className="mb-3 max-w-md mx-auto">
              <label className="flex items-center gap-3 py-2 text-sm font-bold text-slate-700 cursor-pointer">
                <input type="checkbox" checked={verContagem} onChange={(e) => setVerContagem(e.target.checked)} className="w-5 h-5 flex-shrink-0 accent-emerald-600" />
                Mostrar quantas vezes cada dezena saiu
              </label>
              {verContagem && (
                <div className="space-y-3">
                  {escolhaBase('Mostrar as estatísticas da')}
                  <Escolha titulo="Quais dezenas" opcoes={FILTROS} valor={filtro} mudar={setFiltro} />
                  <Escolha titulo="Ordem" opcoes={ORDENS} valor={ordem} mudar={setOrdem} />
                </div>
              )}
            </div>
          )}
          <Cartela type={type} marcadas={dezenas} onToggle={tocar} cheia={dezenas.length >= limite} titulo={`${dezenas.length} marcadas`} contagem={verContagem ? contagem : undefined} dezenas={noVolante} />
          {escondidas.length > 0 && <p className="mt-2 text-xs font-bold text-slate-700">Também {escondidas.length === 1 ? 'está marcada' : 'estão marcadas'}, fora desta lista: {escondidas.map(dois).join(', ')}.</p>}
          {contagem && verContagem && <p className="mt-2 text-xs text-slate-600">O número pequeno é quantas vezes a dezena já saiu nos sorteios {daBase}.</p>}
          {dezenas.length > 0 && <button type="button" onClick={() => { setDezenas([]); recomecar(); }} className="mt-2 py-2 text-sm font-bold text-red-700">Limpar dezenas</button>}
          <div className="mt-3"><ExtraPicker type={type} valor={escolha} mudar={(e) => { setEscolha(e); recomecar(); }} /></div>
        </div>

        <div className="space-y-4">
          <label className="block text-sm font-bold text-slate-700">Dezenas em cada jogo
            <select value={tamanho} onChange={(e) => { setTamanho(Number(e.target.value)); recomecar(); }} className="mt-1 block w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-bold text-slate-800">
              {config.prices.map((p) => <option key={p.numbers} value={p.numbers}>{p.numbers} dezenas: {reais(p.price * vezes)} cada</option>)}
            </select>
          </label>
          <fieldset className="space-y-2">
            <legend className="text-sm font-bold text-slate-700 mb-1">Como criar os jogos</legend>
            {([
              ['todos', 'Todos os jogos possíveis', `Nenhum jogo sai igual a outro. Até ${MAX_DEZENAS} dezenas marcadas.`],
              ['separados', 'Sem repetir dezenas', 'Cada dezena aparece em um jogo só. Dá poucos jogos.'],
            ] as [Modo, string, string][]).map(([id, nome, texto]) => (
              <label key={id} className={`flex gap-3 p-3 rounded-xl border cursor-pointer ${modo === id ? 'border-emerald-600 bg-emerald-50' : 'border-slate-300'}`}>
                <input type="radio" name="modo-desdobrar" checked={modo === id} onChange={() => { setModo(id); recomecar(); }} className="mt-1 accent-emerald-600" />
                <span><span className="block text-sm font-black text-slate-800">{nome}</span><span className="block text-xs text-slate-600">{texto}</span></span>
              </label>
            ))}
          </fieldset>

          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4" aria-live="polite">
            {passou ? (
              <p className="text-sm font-bold text-red-700">Para criar todos os jogos, deixe no máximo {MAX_DEZENAS} dezenas marcadas. Tire {dezenas.length - MAX_DEZENAS}.</p>
            ) : !pronto ? (
              <p className="text-sm text-slate-600">Marque pelo menos {tamanho} dezenas. {tamanho - dezenas.length === 1 ? 'Falta 1.' : `Faltam ${tamanho - dezenas.length}.`}</p>
            ) : (
              <>
                <p className="text-sm text-slate-700">Com {dezenas.length} dezenas dá para fazer</p>
                <p className="text-2xl font-black text-emerald-800">{num(total)} {total === 1 ? 'jogo' : 'jogos'} de {tamanho}</p>
                <p className="mt-1 text-sm text-slate-700">Valor total: <strong>{reais(total * preco)}</strong></p>
                {type === 'MAIS_MILIONARIA' && <p className="mt-2 text-xs text-slate-600">Todos os jogos saem com os mesmos trevos.</p>}
                {type === 'DIA_DE_SORTE' && <p className="mt-2 text-xs text-slate-600">Todos os jogos saem com o mesmo Mês da Sorte.</p>}
                {unico && <p className="mt-2 text-xs text-slate-600">Um único jogo de {dezenas.length} dezenas custa {reais(unico.price * vezes)} e cobre todas essas combinações.</p>}
                {modo === 'separados' && separados.sobra.length > 0 && <p className="mt-2 text-xs text-slate-600">{separados.sobra.length === 1 ? 'Ficou de fora' : 'Ficaram de fora'}: {separados.sobra.map(dois).join(', ')}.</p>}
              </>
            )}
          </div>
          <button type="button" disabled={!pronto} onClick={() => { recomecar(); if (modo === 'separados' && mostrar) setMistura((m) => m + 1); setExtra(completarExtra(type, escolha)); setMostrar(POR_VEZ); }} className={`${botao} w-full bg-emerald-700 hover:bg-emerald-600 text-white`}>
            <Shuffle size={18} /> {mostrar && modo === 'separados' ? 'Misturar de novo' : total > 1 ? `Criar os ${num(total)} jogos` : 'Criar o jogo'}
          </button>
        </div>
      </div>

      {mostrar > 0 && pronto && (
        <div className="border-t border-slate-200 pt-6">
          {estatisticas && modo === 'todos' && total > 1 && (
            <div className="mb-6 bg-emerald-50 border border-emerald-600 rounded-xl p-4">
              <h3 className="flex items-center gap-2 font-black text-slate-800"><Trophy size={18} className="flex-shrink-0 text-emerald-700" /> Quer gastar menos? Escolha só os melhores</h3>
              <p className="mt-1 text-sm text-slate-700">Fazer os {num(total)} jogos custa {reais(total * preco)}. Diga quantos quer fazer, e o simulador escolhe pelas estatísticas {daBase}.</p>
              {escolhaBase('Escolher pelas estatísticas da')}
              <div role="group" aria-label="Jogos parecidos" className="mt-3">
                <p className="mb-1 text-sm font-bold text-slate-700">Quantos jogos podem ter {grupo}?</p>
                <div className="flex gap-1 bg-slate-100 border border-slate-200 p-1 rounded-xl">
                  {LIMITES.map((l) => (
                    <button key={l.id} type="button" aria-pressed={limiteIguais === l.id} onClick={() => mudarLimite(l.id)} className={`flex-1 px-2 py-2.5 rounded-lg text-xs sm:text-sm font-bold ${limiteIguais === l.id ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-slate-200'}`}>{l.nome}</button>
                  ))}
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {limiteIguais === 0 ? `Os jogos podem ficar muito parecidos, com ${iguais} dezenas iguais em vários deles.`
                    : limiteIguais === 2 ? `As mesmas ${iguais} dezenas aparecem juntas em no máximo 2 jogos.`
                    : `Dois jogos nunca têm ${iguais} dezenas iguais. São os mais diferentes entre si.`}
                </p>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); if (quantosOk) escolherMelhores(); }} className="mt-3 flex flex-col sm:flex-row sm:items-end gap-2">
                <label className="text-sm font-bold text-slate-700">Quantos jogos?
                  <input inputMode="numeric" autoComplete="off" maxLength={3} value={quantos} onChange={(e) => setQuantos(e.target.value.replace(/\D/g, ''))} className="mt-1 block w-full sm:w-28 bg-white border border-slate-300 rounded-xl px-3 py-2.5 font-bold text-slate-800" />
                </label>
                <button disabled={!quantosOk} className={`${botao} bg-emerald-700 hover:bg-emerald-600 text-white`}>
                  <Trophy size={16} /> {quantosOk ? `Escolher ${nQuantos === 1 ? 'o melhor' : `os ${nQuantos} melhores`}: ${reais(nQuantos * preco)}` : 'Escolher os melhores'}
                </button>
              </form>
              {!quantosOk && <p className="mt-2 text-sm text-red-700">Digite um número de 1 a {Math.min(total - 1, MAX_MELHORES)}.</p>}
              {melhores && (
                <div className="mt-3 text-sm text-slate-700" aria-live="polite">
                  <p>Escolhidos pelas estatísticas {daBase}. Valor {qtd === 1 ? 'do jogo' : `dos ${num(qtd)} jogos`}: <strong>{reais(qtd * preco)}</strong>. {foraDosMelhores.length === 0 ? 'Todas as suas dezenas aparecem em pelo menos um jogo.' : `Ficaram de fora: ${foraDosMelhores.map(dois).join(', ')}.`}</p>
                  {melhores.length < pedidos && (
                    <p className="mt-2 p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 font-bold">Você pediu {pedidos} jogos, mas com esse limite o simulador encontrou {qtd}. Para ter mais, marque mais dezenas ou aceite mais jogos parecidos.</p>
                  )}
                  {qtd > 1 && <p className="mt-1">{repeticao > 1 ? `Nesta lista, ${grupo} aparece${iguais === 5 || iguais === 4 ? '' : 'm'} em até ${repeticao} jogos.` : `Nesta lista, nenhum jogo repete ${iguais} dezenas de outro.`}</p>}
                  <button type="button" onClick={verTodos} className="py-2 font-bold text-emerald-800 underline">Ver todos os {num(total)} jogos de novo</button>
                </div>
              )}
              <details className="mt-2 text-xs text-slate-600">
                <summary className="cursor-pointer py-1 font-bold">Como a nota é feita</summary>
                <p className="mt-1">Vai de 0 a 100. {base === 'virada' ? 'Metade vem de quantas vezes as dezenas já saíram na Virada. A outra metade vem da mistura: dezenas que já saíram com as que nunca saíram, e pares com ímpares.' : 'Metade vem de quantas vezes as dezenas já saíram, comparando os seus jogos entre si. A outra metade vem da mistura: dezenas que mais saem, do meio e que menos saem, e pares com ímpares.'} Quanto mais perto da mistura mais provável, maior a nota.</p>
              </details>
              <p className="mt-2 text-xs text-slate-600">"Melhor" é só pelas estatísticas. No sorteio, todo jogo do mesmo tamanho tem a mesma chance.</p>
            </div>
          )}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="font-black text-slate-800">{melhores ? (qtd === 1 ? 'O melhor jogo' : `Os ${num(qtd)} melhores jogos`) : total === 1 ? 'Seu jogo' : `Seus ${num(total)} jogos`}</h3>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={baixar} className={`${botao} bg-slate-100 hover:bg-slate-200 text-slate-800`}><Download size={16} /> Baixar lista</button>
              {qtd <= 20 && <ShareButton games={Array.from({ length: qtd }, (_, i) => ({ ...paraSalvar(i), id: `d${i}` }))} label="Compartilhar" />}
              {qtd <= 100 && (
                <button type="button" disabled={faltamSalvar.length === 0 || faltamSalvar.length > vagas} onClick={() => salvar(faltamSalvar)} className={`${botao} bg-slate-800 hover:bg-slate-700 text-white`}>
                  {faltamSalvar.length === 0 ? <><Check size={16} /> Todos salvos</> : <><Save size={16} /> Salvar todos</>}
                </button>
              )}
            </div>
          </div>
          {(qtd > 100 || faltamSalvar.length > vagas) && (
            <p className="mt-2 text-sm text-slate-600">O Histórico guarda até 100 jogos e {vagas === 0 ? 'está cheio' : vagas === 1 ? 'só cabe mais 1' : `cabem mais ${vagas}`}. Para ficar com todos, use Baixar lista.</p>
          )}
          <div className="mt-4 grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {Array.from({ length: Math.min(mostrar, qtd) }, (_, i) => {
              const dz = jogo(i);
              return (
                <div key={i}>
                  <Cartela type={type} marcadas={dz} titulo={melhores ? `${i + 1}º melhor` : `Jogo ${num(i + 1)}`} {...extra} />
                  <div className="max-w-md mx-auto mt-1 flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-slate-800">{dz.map(dois).join(' ')}</span>
                    <button type="button" disabled={salvos.has(i) || vagas === 0} onClick={() => salvar([i])} className="flex-shrink-0 flex items-center gap-1 py-2 text-sm font-bold text-emerald-800 disabled:text-slate-500">
                      {salvos.has(i) ? <><Check size={14} /> Salvo</> : <><Save size={14} /> Salvar</>}
                    </button>
                  </div>
                  {melhores && (
                    <p className="max-w-md mx-auto text-xs text-slate-600">
                      <strong>Nota {Math.round(melhores[i].nota)}</strong>. {base === 'virada' ? 'Na Virada' : type === 'MEGA_SENA' ? 'Na Mega normal' : `N${artigo} ${nomeBase}`}, as dezenas somam {num(melhores[i].vezes)} saídas. {base === 'normal' ? `${melhores[i].faixas[0]} das que mais saem, ${melhores[i].faixas[1]} do meio e ${melhores[i].faixas[2]} das que menos saem` : melhores[i].novas === 0 ? 'Todas já saíram' : melhores[i].novas === tamanho ? 'Nenhuma saiu ainda' : `${tamanho - melhores[i].novas} já ${tamanho - melhores[i].novas === 1 ? 'saiu' : 'saíram'} e ${melhores[i].novas} nunca ${melhores[i].novas === 1 ? 'saiu' : 'saíram'}`}. {melhores[i].pares} pares e {tamanho - melhores[i].pares} ímpares.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          {mostrar < qtd && (
            <button type="button" onClick={() => setMostrar((m) => m + POR_VEZ)} className={`${botao} w-full mt-4 bg-slate-100 hover:bg-slate-200 text-slate-800`}>
              Mostrar mais ({num(Math.min(mostrar, qtd))} de {num(qtd)})
            </button>
          )}
        </div>
      )}
      <p className="text-xs text-slate-500">Mais jogos aumentam a chance e também o gasto. O prêmio máximo só sai se as dezenas sorteadas estiverem entre as que você marcou.</p>
    </div>
  );
};

export default Desdobrador;
