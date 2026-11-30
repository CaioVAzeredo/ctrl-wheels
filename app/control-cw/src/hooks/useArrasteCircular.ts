import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'

export function useArrasteCircular(limiteProporcional: number) {
  const ponteiroAtivo = useRef<number | null>(null)
  const [posicao, atualizarPosicao] = useState({ horizontal: 0, vertical: 0 })

  function acompanharPonteiro(evento: PointerEvent<HTMLElement>) {
    if (ponteiroAtivo.current !== evento.pointerId) return

    const tamanho = evento.currentTarget.getBoundingClientRect()
    const horizontal = evento.clientX - (tamanho.left + tamanho.width / 2)
    const vertical = evento.clientY - (tamanho.top + tamanho.height / 2)
    const distancia = Math.hypot(horizontal, vertical)
    const limite = tamanho.width * limiteProporcional
    const proporcao = distancia > limite ? limite / distancia : 1

    atualizarPosicao({ horizontal: horizontal * proporcao, vertical: vertical * proporcao })
  }

  function pressionarPonteiro(evento: PointerEvent<HTMLElement>) {
    if (evento.button !== 0 || ponteiroAtivo.current !== null) return

    evento.currentTarget.setPointerCapture(evento.pointerId)
    ponteiroAtivo.current = evento.pointerId
    acompanharPonteiro(evento)
  }

  function soltarPonteiro(evento: PointerEvent<HTMLElement>) {
    if (ponteiroAtivo.current !== evento.pointerId) return

    ponteiroAtivo.current = null
    atualizarPosicao({ horizontal: 0, vertical: 0 })
  }

  return { posicao, pressionarPonteiro, acompanharPonteiro, soltarPonteiro }
}
