import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

const GUARDADA = 'analise_senha';
const ler = () => { try { return localStorage.getItem(GUARDADA) || ''; } catch { return ''; } };
const guardar = (s: string) => { try { if (s) localStorage.setItem(GUARDADA, s); else localStorage.removeItem(GUARDADA); } catch { /* só não lembra */ } };

export interface SenhaAnalise {
  faixas: Record<string, string> | null; // null = trancado
  erro: string;
  abrindo: boolean;
  abrir: (senha: string) => void;
  trancar: () => void;
}

/** Senha de 4 números das análises da Virada, conferida no servidor. Vale para as Estatísticas e para o Gerador. */
export function useSenhaAnalise(ativo = true): SenhaAnalise {
  const [faixas, setFaixas] = useState<Record<string, string> | null>(null);
  const [erro, setErro] = useState('');
  const [abrindo, setAbrindo] = useState(false);

  const abrir = useCallback(async (senha: string) => {
    setAbrindo(true);
    setErro('');
    try {
      const r = await fetch('/api/analise', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ senha }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.faixas) { guardar(senha); setFaixas(d.faixas); }
      else {
        if (r.status === 401) guardar('');
        setErro(d.error || 'Não consegui abrir agora. Tente de novo.');
      }
    } catch { setErro('Sem conexão. Tente de novo.'); }
    setAbrindo(false);
  }, []);

  // quem já entrou não digita de novo; se o dono trocou a senha, fecha
  useEffect(() => { const s = ler(); if (ativo && s) abrir(s); }, [ativo, abrir]);

  return { faixas, erro, abrindo, abrir, trancar: () => { guardar(''); setFaixas(null); } };
}

export const FormSenha: React.FC<{ senha: SenhaAnalise }> = ({ senha }) => {
  const [digitada, setDigitada] = useState('');
  return (
    <>
      <form onSubmit={(e) => { e.preventDefault(); senha.abrir(digitada); setDigitada(''); }} className="mt-3 flex items-end gap-2 max-w-xs">
        <label className="flex-1 min-w-0 text-xs font-bold text-slate-500">
          Senha de 4 números
          <input
            type="password" inputMode="numeric" autoComplete="off" required maxLength={4} pattern="[0-9]{4}" title="4 números"
            value={digitada} onChange={(e) => setDigitada(e.target.value.replace(/\D/g, '').slice(0, 4))}
            className="mt-1 w-full bg-white border border-slate-300 rounded-xl px-3 py-2.5 text-lg tracking-[0.4em] text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </label>
        <button disabled={senha.abrindo} className="flex items-center gap-1.5 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white font-black rounded-xl px-4 py-3 text-sm">
          {senha.abrindo && <Loader2 size={16} className="animate-spin" />} Abrir
        </button>
      </form>
      {senha.erro && <p role="alert" className="mt-2 text-sm text-red-700">{senha.erro}</p>}
    </>
  );
};
