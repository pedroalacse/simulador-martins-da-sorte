import React from 'react';
import { FileText } from 'lucide-react';
import { SorteioEspecial } from '../lib/estatisticas';
import { relatorioVirada } from '../lib/relatorioVirada';
import BotoesPdf from './BotoesPdf';

const RelatorioVirada: React.FC<{ viradas: SorteioEspecial[] }> = ({ viradas }) => (
  <section className="border border-slate-200 rounded-2xl p-4">
    <h3 className="flex items-center gap-2 font-black text-slate-800"><FileText size={18} className="flex-shrink-0 text-emerald-600" /> Relatório em PDF</h3>
    <p className="mt-1 mb-3 text-sm text-slate-600">Um resumo da Mega da Virada: dezenas mais sorteadas, as que nunca saíram, todos os resultados e o que repetiu de uma edição para a outra.</p>
    <BotoesPdf criar={() => relatorioVirada(viradas)} nome="relatorio-mega-da-virada.pdf" titulo="Relatório da Mega da Virada" />
  </section>
);

export default RelatorioVirada;
