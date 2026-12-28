export type FaixaBateria = 'baixa' | 'media' | 'alta';

export type PropriedadesIndicadorBateria = {
  nivel?: number;
  faixa?: FaixaBateria;
};
