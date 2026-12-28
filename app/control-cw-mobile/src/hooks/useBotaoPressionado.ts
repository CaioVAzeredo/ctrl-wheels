import { useEffect, useEffectEvent, useRef } from 'react';
import { AppState } from 'react-native';

export function useBotaoPressionado(aoPressionar: () => void, aoSoltar: () => void, aoSair = aoSoltar) {
  const pressionado = useRef(false);

  const soltarAoSair = useEffectEvent(() => {
    if (!pressionado.current) return;

    pressionado.current = false;
    aoSair();
  });

  useEffect(() => {
    const observador = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') soltarAoSair();
    });
    return () => {
      observador.remove();
      soltarAoSair();
    };
  }, []);

  return {
    onPressIn() {
      if (pressionado.current) return;

      pressionado.current = true;
      aoPressionar();
    },
    onPressOut() {
      if (!pressionado.current) return;

      pressionado.current = false;
      aoSoltar();
    },
  };
}
