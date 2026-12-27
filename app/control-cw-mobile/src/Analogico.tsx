import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AppState, View } from 'react-native'
import type { GestureResponderEvent, NativeTouchEvent } from 'react-native'
import { cores } from './tema'

type Posicao = { horizontal: number; vertical: number }
const centro = { horizontal: 0, vertical: 0 }

export default function Analogico({
  nome, tamanho, borda, aoMover,
}: {
  nome: string
  tamanho: number
  borda: number
  aoMover: (horizontal: number, vertical: number) => void
}) {
  const [posicao, atualizarPosicao] = useState<Posicao>(centro)
  const toque = useRef<{ id: string; origemX: number; origemY: number } | null>(null)
  const ultimaPosicao = useRef(centro)
  const temporizador = useRef<ReturnType<typeof setInterval> | undefined>(undefined)

  function parar() {
    if (!toque.current) return

    clearInterval(temporizador.current)
    toque.current = null
    ultimaPosicao.current = centro
    atualizarPosicao(centro)
    aoMover(0, 0)
  }

  const centralizarAoSair = useEffectEvent((montado: boolean) => {
    if (montado) parar()
    else if (toque.current) aoMover(0, 0)
  })
  useEffect(() => {
    const observador = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') centralizarAoSair(true)
    })
    return () => {
      observador.remove()
      clearInterval(temporizador.current)
      centralizarAoSair(false)
      toque.current = null
    }
  }, [])

  function mover(dedo: NativeTouchEvent) {
    if (!toque.current) return

    const horizontal = dedo.pageX - toque.current.origemX
    const vertical = dedo.pageY - toque.current.origemY
    const limite = tamanho * 0.4
    const distancia = Math.hypot(horizontal, vertical)
    const escala = distancia > limite ? limite / distancia : 1
    atualizarPosicao({ horizontal: horizontal * escala, vertical: vertical * escala })

    const x = Math.round(horizontal * escala / limite * 100)
    const y = Math.round(-vertical * escala / limite * 100)
    if (ultimaPosicao.current.horizontal === x && ultimaPosicao.current.vertical === y) return

    ultimaPosicao.current = { horizontal: x, vertical: y }
    aoMover(x, y)
  }

  function iniciar(evento: GestureResponderEvent) {
    if (toque.current) return
    const dedo = evento.nativeEvent.changedTouches[0]
    if (!dedo) return

    toque.current = {
      id: dedo.identifier,
      origemX: dedo.pageX - dedo.locationX + tamanho / 2,
      origemY: dedo.pageY - dedo.locationY + tamanho / 2,
    }
    mover(dedo)
    temporizador.current = setInterval(() => {
      const ultima = ultimaPosicao.current
      if (ultima.horizontal !== 0 || ultima.vertical !== 0) aoMover(ultima.horizontal, ultima.vertical)
    }, 100)
  }

  function acompanhar(evento: GestureResponderEvent) {
    const dedo = evento.nativeEvent.changedTouches.find((item) => item.identifier === toque.current?.id)
    if (dedo) mover(dedo)
  }

  return (
    <View
      accessible
      accessibilityLabel={nome}
      onTouchStart={iniciar}
      onTouchMove={acompanhar}
      onTouchEnd={(evento) => {
        if (evento.nativeEvent.changedTouches.some((item) => item.identifier === toque.current?.id)) parar()
      }}
      onTouchCancel={parar}
      style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2, backgroundColor: cores.azul }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute', top: borda, bottom: borda, left: borda, right: borda,
          borderRadius: tamanho / 2, backgroundColor: cores.analogico,
          transform: [{ translateX: posicao.horizontal }, { translateY: posicao.vertical }],
        }}
      />
    </View>
  )
}
