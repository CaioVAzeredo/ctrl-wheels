import { useEffect, useRef } from 'react'
import type { MouseEvent, PointerEvent } from 'react'

export function usePressaoLonga(duracao = 2000) {
  const temporizador = useRef<number | null>(null)
  const ponteiro = useRef<{ id: number; horizontal: number; vertical: number } | null>(null)
  const completou = useRef(false)

  useEffect(() => {
    return () => {
      if (temporizador.current !== null) window.clearTimeout(temporizador.current)
    }
  }, [])

  function cancelarPressao() {
    if (temporizador.current !== null) window.clearTimeout(temporizador.current)
    temporizador.current = null
    ponteiro.current = null
  }

  function iniciarPressao(evento: PointerEvent<HTMLElement>, aoCompletar: () => void) {
    if (!evento.isPrimary || evento.button !== 0 || ponteiro.current !== null) return

    completou.current = false
    ponteiro.current = { id: evento.pointerId, horizontal: evento.clientX, vertical: evento.clientY }
    temporizador.current = window.setTimeout(() => {
      cancelarPressao()
      completou.current = true
      aoCompletar()
    }, duracao)
  }

  function acompanharPressao(evento: PointerEvent<HTMLElement>) {
    const inicio = ponteiro.current
    if (!inicio || evento.pointerId !== inicio.id) return

    const distancia = Math.hypot(evento.clientX - inicio.horizontal, evento.clientY - inicio.vertical)
    if (distancia > 10) cancelarPressao()
  }

  function terminarPressao(evento: PointerEvent<HTMLElement>) {
    if (evento.pointerId === ponteiro.current?.id) cancelarPressao()
  }

  function impedirCliqueDepoisDeSegurar(evento: MouseEvent<HTMLElement>) {
    if (!completou.current || evento.detail === 0) return

    completou.current = false
    evento.preventDefault()
  }

  return { iniciarPressao, acompanharPressao, terminarPressao, impedirCliqueDepoisDeSegurar }
}
