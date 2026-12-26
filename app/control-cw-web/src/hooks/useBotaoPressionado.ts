import { useEffect, useEffectEvent, useRef } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'

export function useBotaoPressionado(aoPressionar: () => void, aoSoltar: () => void, aoSair = aoSoltar) {
  const fonteDaPressao = useRef<number | ' ' | 'Enter' | null>(null)

  function soltar() {
    if (fonteDaPressao.current === null) return

    fonteDaPressao.current = null
    aoSoltar()
  }

  const soltarAoSair = useEffectEvent(() => {
    if (fonteDaPressao.current === null) return

    fonteDaPressao.current = null
    aoSair()
  })

  useEffect(() => () => soltarAoSair(), [])

  function pressionarComPonteiro(evento: PointerEvent<HTMLButtonElement>) {
    if (evento.button !== 0 || fonteDaPressao.current !== null) return

    evento.currentTarget.setPointerCapture(evento.pointerId)
    fonteDaPressao.current = evento.pointerId
    aoPressionar()
  }

  function soltarComPonteiro(evento: PointerEvent<HTMLButtonElement>) {
    if (fonteDaPressao.current === evento.pointerId) soltar()
  }

  function pressionarComTeclado(evento: KeyboardEvent<HTMLButtonElement>) {
    if (evento.key !== ' ' && evento.key !== 'Enter') return

    evento.preventDefault()
    if (evento.repeat || fonteDaPressao.current !== null) return

    fonteDaPressao.current = evento.key
    aoPressionar()
  }

  return {
    onPointerDown: pressionarComPonteiro,
    onPointerUp: soltarComPonteiro,
    onPointerCancel: soltarComPonteiro,
    onLostPointerCapture: soltarComPonteiro,
    onKeyDown: pressionarComTeclado,
    onKeyUp: (evento: KeyboardEvent<HTMLButtonElement>) => {
      if (fonteDaPressao.current === evento.key) soltar()
    },
    onBlur: () => {
      if (typeof fonteDaPressao.current === 'string') soltar()
    },
  }
}
