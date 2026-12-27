import type { ReactNode } from 'react'
import { Image, Pressable, StyleSheet, Text, View } from 'react-native'
import type { StyleProp, ViewStyle } from 'react-native'
import Svg, { Polygon } from 'react-native-svg'
import { cores } from './tema'

export function Logo({ tamanho }: { tamanho: number }) {
  return <Image source={require('../assets/logo.png')} resizeMode="contain" accessibilityLabel="CTRL Wheels" style={{ width: tamanho, height: tamanho }} />
}

export function IconeBluetooth({ largura, altura, cor }: { largura: number; altura: number; cor: string }) {
  return (
    <Svg width={largura} height={altura} viewBox="0 0 100 100" preserveAspectRatio="none" accessible={false}>
      <Polygon fill={cor} points="44,0 98,25 61,50 98,75 44,100 44,61 10,81 0,73 37,50 0,27 10,19 44,39 44,0 57,23 57,39 79,25 57,14 57,23 44,0 44,100 57,86 79,75 57,61 57,86 44,100" />
    </Svg>
  )
}

export function Botao({
  rotulo, children, estilo, desabilitado, aoTocar, aoPressionar, aoSoltar, margemDePressao,
}: {
  rotulo: string
  children: ReactNode
  estilo?: StyleProp<ViewStyle>
  desabilitado?: boolean
  aoTocar?: () => void
  aoPressionar?: () => void
  aoSoltar?: () => void
  margemDePressao?: number
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      disabled={desabilitado}
      android_disableSound
      onPress={aoTocar}
      onPressIn={aoPressionar}
      onPressOut={aoSoltar}
      pressRetentionOffset={margemDePressao}
      style={({ pressed }) => [
        estilos.botao, estilo, desabilitado && estilos.desabilitado, pressed && estilos.pressionado,
      ]}
    >
      {children}
    </Pressable>
  )
}

export function Bateria({ nivel, altura, rem }: { nivel?: number; altura: number; rem: number }) {
  const preenchimento = nivel === undefined || nivel <= 25 ? cores.vermelhoBateria
    : nivel < 75 ? cores.amareloBateria : cores.verdeBateria
  return (
    <View style={estilos.bateria}>
      <View style={[estilos.barra, { height: altura, borderWidth: rem / 4 }]}>
        {nivel !== undefined && <View style={[estilos.preenchimento, { backgroundColor: preenchimento, width: `${nivel}%` }]} />}
        {[1, 2, 3, 4, 5, 6, 7].map((marca) => (
          <View key={marca} style={[estilos.marca, { left: `${marca * 12.5}%` }]} />
        ))}
      </View>
      <Text style={[
        estilos.textoBateria, {
          color: nivel === undefined ? cores.vermelhoTexto : preenchimento,
          fontSize: rem * 0.75, lineHeight: rem, marginTop: rem / 4,
        },
      ]}>
        {nivel === undefined ? 'Bateria indisponível' : `${nivel}%`}
      </Text>
    </View>
  )
}

const estilos = StyleSheet.create({
  botao: { alignItems: 'center', justifyContent: 'center' },
  pressionado: { opacity: 0.5 },
  desabilitado: { opacity: 0.5 },
  bateria: { width: '100%' },
  barra: { borderColor: '#000', backgroundColor: '#000', borderRadius: 999, overflow: 'hidden' },
  preenchimento: { position: 'absolute', top: 0, bottom: 0, borderTopLeftRadius: 999, borderBottomLeftRadius: 999 },
  marca: { position: 'absolute', top: '15%', bottom: '15%', width: 1, backgroundColor: '#b5b5b5' },
  textoBateria: { fontWeight: '700', includeFontPadding: false, textAlign: 'center' },
})
