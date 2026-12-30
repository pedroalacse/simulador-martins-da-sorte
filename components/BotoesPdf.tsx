import React, { useState } from 'react';
import { Download, Share2 } from 'lucide-react';

// só celulares (e alguns computadores) deixam mandar um arquivo direto para outro aplicativo
const podeEnviar = () => {
  try { return !!navigator.canShare?.({ files: [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch { return false; }
};

/** Botões para baixar um PDF e, no celular, enviar para outro aplicativo. O PDF só é feito quando a pessoa toca. */
const BotoesPdf: React.FC<{ criar: () => Blob; nome: string; titulo: string }> = ({ criar, nome, titulo }) => {
  const [enviar] = useState(podeEnviar);
  const [aviso, setAviso] = useState('');

  const baixar = () => {
    const url = URL.createObjectURL(criar());
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    setAviso('PDF baixado. Procure na pasta de downloads.');
  };
  const mandar = async () => {
    setAviso('');
    try { await navigator.share({ files: [new File([criar()], nome, { type: 'application/pdf' })], title: titulo }); }
    catch (e: any) { if (e?.name !== 'AbortError') setAviso('Não consegui enviar por aqui. Use o botão Baixar PDF.'); }
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={baixar} className="flex items-center gap-2 bg-emerald-700 hover:bg-emerald-600 text-white font-black rounded-xl px-4 py-3 text-sm"><Download size={16} /> Baixar PDF</button>
        {enviar && <button type="button" onClick={mandar} className="flex items-center gap-2 bg-white border border-emerald-700 text-emerald-800 hover:bg-emerald-50 font-black rounded-xl px-4 py-3 text-sm"><Share2 size={16} /> Enviar PDF</button>}
      </div>
      {aviso && <p role="status" className="mt-2 text-sm text-slate-600">{aviso}</p>}
    </div>
  );
};

export default BotoesPdf;
