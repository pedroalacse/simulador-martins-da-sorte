import React, { useEffect, useState } from 'react';
import { CalendarClock } from 'lucide-react';

// Mega da Virada 2026 (concurso 3100), horários de Brasília divulgados pela Caixa
const FIM_APOSTAS = Date.UTC(2027, 0, 1, 1, 0); // 31/12 às 22h
const FIM_BOLAO = Date.UTC(2027, 0, 1, 12, 0); // 01/01 às 9h
const SORTEIO = Date.UTC(2027, 0, 1, 14, 0); // 01/01 às 11h

// Aviso com o prazo da Virada. Muda sozinho quando as apostas fecham e some na hora do sorteio.
const AvisoVirada: React.FC = () => {
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  if (agora >= SORTEIO) return null;
  const aberta = agora < FIM_APOSTAS;
  const bolao = agora < FIM_BOLAO;
  return (
    <section aria-label="Prazo da Mega da Virada" className="mb-6 bg-amber-50 border-2 border-amber-400 rounded-2xl p-4 flex gap-3">
      <CalendarClock className="text-amber-700 flex-shrink-0 mt-0.5" size={24} />
      <div className="text-sm text-slate-700">
        <h2 className="text-base font-black text-slate-900">Sorteio da Mega da Virada: sexta, 01/01/2027, às 11h</h2>
        <ul className="mt-2 space-y-1">
          <li><strong>Apostas:</strong> {aberta ? <strong className="text-amber-800">até quinta, 31/12, às 22h</strong> : 'encerradas'}</li>
          <li><strong>Bolão Caixa pela internet:</strong> {bolao ? 'até sexta, 01/01, às 9h' : 'encerrado'}</li>
        </ul>
        {aberta && <p className="mt-2">A lotérica pode fechar antes das 22h. Confirme o horário na sua. <a href="/?noticia=mega-da-virada-2026-ate-quando-apostar" className="font-bold text-emerald-800 underline underline-offset-2">Saiba mais</a></p>}
        <p className="mt-2 text-xs text-slate-600">Horários de Brasília. Este simulador não registra apostas: o jogo só vale se for feito na lotérica ou nos canais da Caixa.</p>
      </div>
    </section>
  );
};

export default AvisoVirada;
