import React, { useMemo } from 'react';
import { SorteioEspecial } from '../lib/estatisticas';
import { perfilDaVirada, relatorioVirada, sequenciaSemRepetir } from '../lib/relatorioVirada';
import ResumoLoteria from './ResumoLoteria';

const ResumoVirada: React.FC<{ viradas: SorteioEspecial[] }> = ({ viradas }) => {
  const perfil = useMemo(() => perfilDaVirada(viradas), [viradas]);
  return (
    <ResumoLoteria
      nome="Mega da Virada" nomes="edições" perfil={perfil} extras={sequenciaSemRepetir(viradas)}
      pdf={() => relatorioVirada(viradas)} arquivo="relatorio-mega-da-virada.pdf"
    />
  );
};

export default ResumoVirada;
