import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { GestureResponderEvent, NativeTouchEvent } from 'react-native';

const centro = { horizontal: 0, vertical: 0 };

export function useArrasteCircular(
  tamanho: number,
  aoMover?: (horizontal: number, vertical: number) => void,
) {
  const [posicao, atualizarPosicao] = useState(centro);
  const [arrastando, atualizarArrastando] = useState(false);
  const toque = useRef<{ id: NativeTouchEvent['identifier']; origemX: number; origemY: number } | null>(null);
  const ultimaPosicao = useRef(centro);

  function centralizar() {
    if (!toque.current) return;

    toque.current = null;
    ultimaPosicao.current = centro;
    atualizarPosicao(centro);
    atualizarArrastando(false);
    aoMover?.(0, 0);
  }

  const centralizarEmSegundoPlano = useEffectEvent(centralizar);
  const centralizarAoDesmontar = useEffectEvent(() => {
    if (toque.current) aoMover?.(0, 0);
  });
  const repetirPosicao = useEffectEvent(() => {
    if (!toque.current) return;

    const { horizontal, vertical } = ultimaPosicao.current;
    if (horizontal !== 0 || vertical !== 0) aoMover?.(horizontal, vertical);
  });

  useEffect(() => {
    const observador = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') centralizarEmSegundoPlano();
    });
    return () => {
      observador.remove();
      centralizarAoDesmontar();
    };
  }, []);

  useEffect(() => {
    if (!arrastando || !aoMover) return;

    const intervalo = setInterval(() => repetirPosicao(), 100);
    return () => clearInterval(intervalo);
  }, [arrastando, aoMover]);

  function mover(dedo: NativeTouchEvent) {
    const inicio = toque.current;
    if (!inicio) return;

    const horizontal = dedo.pageX - inicio.origemX;
    const vertical = dedo.pageY - inicio.origemY;
    const limite = tamanho * 0.4;
    const distancia = Math.hypot(horizontal, vertical);
    const proporcao = distancia > limite ? limite / distancia : 1;
    const deslocamento = { horizontal: horizontal * proporcao, vertical: vertical * proporcao };
    atualizarPosicao(deslocamento);

    const horizontalPercentual = Math.round(deslocamento.horizontal / limite * 100);
    const verticalPercentual = Math.round(-deslocamento.vertical / limite * 100);
    if (ultimaPosicao.current.horizontal === horizontalPercentual && ultimaPosicao.current.vertical === verticalPercentual) return;

    ultimaPosicao.current = { horizontal: horizontalPercentual, vertical: verticalPercentual };
    aoMover?.(horizontalPercentual, verticalPercentual);
  }

  function iniciar(evento: GestureResponderEvent) {
    if (toque.current || tamanho <= 0) return;

    const dedo = evento.nativeEvent.changedTouches[0];
    if (!dedo) return;

    toque.current = {
      id: dedo.identifier,
      origemX: dedo.pageX - dedo.locationX + tamanho / 2,
      origemY: dedo.pageY - dedo.locationY + tamanho / 2,
    };
    atualizarArrastando(true);
    mover(dedo);
  }

  function acompanhar(evento: GestureResponderEvent) {
    const dedo = evento.nativeEvent.changedTouches.find((item) => item.identifier === toque.current?.id);
    if (dedo) mover(dedo);
  }

  function soltar(evento: GestureResponderEvent) {
    if (evento.nativeEvent.changedTouches.some((item) => item.identifier === toque.current?.id)) centralizar();
  }

  return { posicao, iniciar, acompanhar, soltar, centralizar };
}
