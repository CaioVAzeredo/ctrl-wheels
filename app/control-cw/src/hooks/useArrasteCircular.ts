import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { PointerEvent } from 'react'

export function useArrasteCircular(limiteProporcional: number, aoMover?: (horizontal: number, vertical: number) => void) {
  const ponteiroAtivo = useRef<number | null>(null)
  const [posicao, atualizarPosicao] = useState({ horizontal: 0, vertical: 0 })
  const ultimaPosicaoEnviada = useRef({ horizontal: 0, vertical: 0 })

  const centralizarAoSair = useEffectEvent(() => {
    if (ponteiroAtivo.current !== null) aoMover?.(0, 0)
  })

  const repetirPosicao = useEffectEvent(() => {
    if (ponteiroAtivo.current === null) return

    const { horizontal, vertical } = ultimaPosicaoEnviada.current
    if (horizontal !== 0 || vertical !== 0) aoMover?.(horizontal, vertical)
  })

  const [arrastando, atualizarArrastando] = useState(false)
  useEffect(() => {
    if (!arrastando) return

    const intervalo = window.setInterval(() => repetirPosicao(), 100)
    return () => window.clearInterval(intervalo)
  }, [arrastando])

  useEffect(() => () => centralizarAoSair(), [])

  function acompanharPonteiro(evento: PointerEvent<HTMLElement>) {
    if (ponteiroAtivo.current !== evento.pointerId) return

    const tamanho = evento.currentTarget.getBoundingClientRect()
    const horizontal = evento.clientX - (tamanho.left + tamanho.width / 2)
    const vertical = evento.clientY - (tamanho.top + tamanho.height / 2)
    const distancia = Math.hypot(horizontal, vertical)
    const limite = tamanho.width * limiteProporcional
    const proporcao = distancia > limite ? limite / distancia : 1

    const deslocamento = { horizontal: horizontal * proporcao, vertical: vertical * proporcao }
    atualizarPosicao(deslocamento)

    if (!aoMover || limite <= 0) return

    const horizontalPercentual = Math.round(deslocamento.horizontal / limite * 100)
    const verticalPercentual = Math.round(-deslocamento.vertical / limite * 100)
    const anterior = ultimaPosicaoEnviada.current
    if (horizontalPercentual === anterior.horizontal && verticalPercentual === anterior.vertical) return

    ultimaPosicaoEnviada.current = { horizontal: horizontalPercentual, vertical: verticalPercentual }
    aoMover(horizontalPercentual, verticalPercentual)
  }

  function pressionarPonteiro(evento: PointerEvent<HTMLElement>) {
    if (evento.button !== 0 || ponteiroAtivo.current !== null) return

    evento.currentTarget.setPointerCapture(evento.pointerId)
    ponteiroAtivo.current = evento.pointerId
    atualizarArrastando(true)
    acompanharPonteiro(evento)
  }

  function soltarPonteiro(evento: PointerEvent<HTMLElement>) {
    if (ponteiroAtivo.current !== evento.pointerId) return

    ponteiroAtivo.current = null
    atualizarArrastando(false)
    atualizarPosicao({ horizontal: 0, vertical: 0 })
    ultimaPosicaoEnviada.current = { horizontal: 0, vertical: 0 }
    aoMover?.(0, 0)
  }

  return { posicao, pressionarPonteiro, acompanharPonteiro, soltarPonteiro }
}
