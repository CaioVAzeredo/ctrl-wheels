import { useState } from 'react';

export function useSelecaoUnica<Identificador extends string | number>(opcoes: readonly Identificador[]) {
  const [selecao, selecionar] = useState<Identificador | null>(null);
  const selecionado = selecao !== null && opcoes.includes(selecao) ? selecao : null;

  return { selecionado, selecionar };
}
