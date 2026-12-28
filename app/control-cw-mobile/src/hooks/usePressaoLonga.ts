import { useRef } from 'react';
import type { GestureResponderEvent } from 'react-native';

export function usePressaoLonga<Identificador extends string | number>(duracao = 2000) {
  const ultimoToque = useRef<{ id: Identificador; horario: number } | null>(null);

  function acoesDePressao(id: Identificador, aoTocar?: () => void, aoAbrirAcoes?: () => void) {
    return {
      delayLongPress: duracao,
      onPress: ({ nativeEvent }: GestureResponderEvent) => {
        const horario = nativeEvent.timestamp;
        const anterior = ultimoToque.current;
        if (aoAbrirAcoes && anterior?.id === id && horario >= anterior.horario && horario - anterior.horario < 300) {
          ultimoToque.current = null;
          aoAbrirAcoes();
          return;
        }

        ultimoToque.current = aoAbrirAcoes ? { id, horario } : null;
        aoTocar?.();
      },
      onLongPress: aoAbrirAcoes && (() => {
        ultimoToque.current = null;
        aoAbrirAcoes();
      }),
    };
  }

  return { acoesDePressao };
}
