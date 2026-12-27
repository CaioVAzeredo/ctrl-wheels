import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AppState, ScrollView, StyleSheet, Text, View } from 'react-native'
import Svg, { Polygon } from 'react-native-svg'
import Analogico from './Analogico'
import { Bateria, Botao, IconeBluetooth, Logo } from './componentes'
import type { EnviarComando } from './bluetooth/protocolo'
import { cores, limitar } from './tema'

function usePressao(enviar: EnviarComando, comando: string, antesDeSair?: () => void) {
  const pressionado = useRef(false)

  function soltar() {
    if (!pressionado.current) return
    pressionado.current = false
    void enviar(`${comando}_OFF`)
  }

  const soltarAoSair = useEffectEvent(() => {
    if (!pressionado.current) return
    antesDeSair?.()
    soltar()
  })

  useEffect(() => {
    const observador = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') soltarAoSair()
    })
    return () => {
      observador.remove()
      soltarAoSair()
    }
  }, [])

  return {
    aoPressionar: () => {
      pressionado.current = true
      void enviar(`${comando}_ON`)
    },
    aoSoltar: soltar,
  }
}

function calcularMedidas(largura: number, altura: number) {
  const rem = largura > 1024 ? 18 : 16
  const retrato = altura >= largura
  const paisagem = !retrato && largura >= 30 * rem
  const paisagemBaixa = paisagem && altura <= 26 * rem
  const tamanhoBotao = retrato
    ? limitar(Math.min(largura * 0.115, altura * 0.065), 2.375 * rem, 3.125 * rem)
    : paisagemBaixa ? limitar(altura * 0.16, 1.75 * rem, 3.5 * rem)
      : limitar(largura * 0.071, 2.625 * rem, 4 * rem)
  const tamanhoAnalogico = retrato
    ? limitar(Math.min(largura * 0.17, altura * 0.09), 3.25 * rem, 5 * rem)
    : paisagemBaixa ? limitar(altura * 0.26, 2.25 * rem, 5 * rem)
      : limitar(largura * 0.12, 4.25 * rem, 7 * rem)
  const tamanhoLogo = retrato
    ? limitar(Math.min(largura * 0.27, altura * 0.15), 5 * rem, 7 * rem)
    : paisagemBaixa ? limitar(altura * 0.30, 2.25 * rem, 5.5 * rem)
      : (largura >= 40 * rem ? 6 : 5) * rem

  return {
    rem, retrato, paisagem, tamanhoBotao, tamanhoAnalogico, tamanhoLogo,
    alturaBarra: (paisagemBaixa ? 1 : 1.75) * rem,
    tamanhoLetra: paisagemBaixa ? tamanhoBotao * 0.72 : limitar(largura * 0.05, 1.5 * rem, 2.6 * rem),
    margemHorizontal: (largura >= 40 * rem ? 1.5 : 1) * rem,
    margemVertical: paisagemBaixa ? limitar(altura * 0.025, rem / 4, 0.75 * rem) : 1.25 * rem,
    espacoVertical: retrato ? limitar(altura * 0.012, rem / 4, 0.75 * rem)
      : paisagemBaixa ? limitar(altura * 0.02, rem / 4, 0.75 * rem) : (paisagem ? 0.75 : 1) * rem,
    espacoHorizontal: (paisagem ? 1 : 0.5) * rem,
  }
}

type Propriedades = {
  largura: number
  altura: number
  conectado: boolean
  nivelBateria?: number
  mensagem?: string | null
  enviarComando: EnviarComando
  abrirConexao: () => void
}

export default function Controle({ largura, altura, conectado, nivelBateria, mensagem, enviarComando, abrirConexao }: Propriedades) {
  const medidas = calcularMedidas(largura, altura)
  const { rem, tamanhoBotao, tamanhoAnalogico, tamanhoLogo, retrato, paisagem, espacoHorizontal, espacoVertical } = medidas
  const [alturaMensagem, atualizarAlturaMensagem] = useState(0)
  const freio = usePressao(enviarComando, 'FREIO', () => enviarComando('ANALOG E 0 0', 'E'))
  const lampejo = usePressao(enviarComando, 'LAMPEJO')
  const larguraLayout = Math.min(largura - medidas.margemHorizontal * 2, 64 * rem)
  const colunaPaisagem = (larguraLayout - 2 * espacoHorizontal) / 3.6
  const espacoBotoes = rem / 4
  const alturaBotoes = tamanhoBotao * 3 + espacoBotoes * 2
  const alturaMinimaRetrato = tamanhoLogo + medidas.alturaBarra + 1.25 * rem
    + alturaBotoes + tamanhoAnalogico + 2 * rem + 3 * espacoVertical
  const alturaLayoutRetrato = limitar(
    Math.max(altura, 30 * rem) - 2 * medidas.margemVertical - (mensagem ? alturaMensagem : 0),
    alturaMinimaRetrato, 54 * rem,
  )
  const tamanhoArea = { height: tamanhoBotao, width: tamanhoBotao }

  function seta(rotulo: string, graus: number, comando?: string) {
    const lado = tamanhoBotao * 0.88
    return (
      <Botao rotulo={rotulo} estilo={tamanhoArea}
        margemDePressao={comando ? undefined : Math.max(largura, altura)}
        {...(comando ? { aoTocar: () => enviarComando(comando) } : lampejo)}
      >
        <Svg width={lado} height={lado} viewBox="0 0 100 100" style={{ transform: [{ rotate: `${graus}deg` }] }}>
          <Polygon points="50,8 100,86 0,86" fill={cores.azul} />
        </Svg>
      </Botao>
    )
  }

  function letra(valor: string) {
    const ehFreio = valor === 'B'
    return (
      <Botao
        rotulo={ehFreio ? 'Freio (B)' : valor}
        estilo={[tamanhoArea, estilos.botaoAzul]}
        margemDePressao={ehFreio ? Math.max(largura, altura) : undefined}
        {...(ehFreio ? freio : { aoTocar: () => enviarComando(valor) })}
      >
        <Text style={[estilos.textoBotao, { fontSize: medidas.tamanhoLetra, lineHeight: medidas.tamanhoLetra }]}>{valor}</Text>
      </Botao>
    )
  }

  function analogico(lado: 'E' | 'D') {
    return (
      <Analogico
        nome={lado === 'E' ? 'Analógico esquerdo' : 'Analógico direito'}
        tamanho={tamanhoAnalogico} borda={rem / 4}
        aoMover={(horizontal, vertical) => enviarComando(`ANALOG ${lado} ${horizontal} ${vertical}`, lado)}
      />
    )
  }

  const direcional = (
    <View style={[estilos.grupo, { gap: espacoBotoes }]}>
      {seta('Luz alta', 0, 'LUZ_ALTA')}
      <View style={[estilos.linha, { gap: espacoBotoes }]}>
        {seta('Esquerda', -90, 'ESQUERDA')}
        <Botao rotulo="Botão central do direcional" estilo={tamanhoArea} aoTocar={() => enviarComando('CENTRO')}>
          <View style={[estilos.botaoAzul, { width: '65%', height: '65%' }]} />
        </Botao>
        {seta('Direita', 90, 'DIREITA')}
      </View>
      {seta('Lampejo de luz alta', 180)}
    </View>
  )
  const letras = (
    <View style={[estilos.grupo, { gap: espacoBotoes }]}>
      {letra('A')}
      <View style={[estilos.linha, { gap: espacoBotoes }]}>{letra('X')}{letra('Y')}</View>
      {letra('B')}
    </View>
  )
  const painel = (
    <View style={[estilos.grupo, { width: '100%', maxWidth: 28 * rem }]}>
      <Logo tamanho={tamanhoLogo} />
      <Bateria nivel={nivelBateria} altura={medidas.alturaBarra} rem={rem} />
    </View>
  )
  const rodape = (
    <View style={[estilos.linha, { alignItems: 'center', justifyContent: 'center', gap: 0.75 * rem }]}>
      <Botao
        rotulo="OPTIONS"
        estilo={[estilos.botaoAzul, { paddingHorizontal: 0.75 * rem, paddingVertical: rem / 4 }]}
        aoTocar={() => {
          void enviarComando('OPTIONS')
          abrirConexao()
        }}
      >
        <Text style={[estilos.textoBotao, { fontSize: 0.875 * rem, lineHeight: 0.875 * rem }]}>OPTIONS</Text>
      </Botao>
      <View accessible accessibilityLabel={conectado ? 'Bluetooth conectado' : 'Bluetooth desconectado'}>
        <IconeBluetooth largura={1.25 * rem} altura={2 * rem} cor={conectado ? cores.verde : cores.vermelho} />
      </View>
    </View>
  )

  return (
    <ScrollView
      bounces={false}
      scrollEnabled={retrato && alturaLayoutRetrato + 2 * medidas.margemVertical + (mensagem ? alturaMensagem : 0) > altura + 1}
      keyboardShouldPersistTaps="always"
      style={estilos.tela}
      contentContainerStyle={[
        estilos.conteudo,
        {
          minHeight: retrato ? Math.max(altura, 30 * rem) : altura,
          paddingHorizontal: medidas.margemHorizontal,
          paddingVertical: medidas.margemVertical,
        },
      ]}
    >
      {paisagem ? (
        <View style={{ width: larguraLayout, rowGap: espacoVertical }}>
          <View style={[estilos.linha, { gap: espacoHorizontal }]}>
            <View style={[estilos.grupo, { width: colunaPaisagem }]}>{direcional}</View>
            <View style={[estilos.grupo, { width: colunaPaisagem * 1.6 }]}>{painel}</View>
            <View style={[estilos.grupo, { width: colunaPaisagem }]}>{letras}</View>
          </View>
          <View style={[estilos.linha, { gap: espacoHorizontal }]}>
            <View style={{ width: colunaPaisagem, alignItems: 'flex-end', transform: [{ translateX: 0.75 * rem }] }}>{analogico('E')}</View>
            <View style={{ width: colunaPaisagem * 1.6, justifyContent: 'flex-end' }}>{rodape}</View>
            <View style={{ width: colunaPaisagem, alignItems: 'flex-start', transform: [{ translateX: -0.75 * rem }] }}>{analogico('D')}</View>
          </View>
        </View>
      ) : (
        <View style={{ width: larguraLayout, gap: espacoVertical, height: retrato ? alturaLayoutRetrato : undefined }}>
          <View style={[estilos.grupo, {
            justifyContent: 'center', flexGrow: retrato ? 36 : 0, flexBasis: retrato ? 0 : 'auto',
            minHeight: tamanhoLogo + medidas.alturaBarra + 1.25 * rem,
          }]}>{painel}</View>
          <View style={[estilos.linha, estilos.centralizar, {
            gap: espacoHorizontal, flexGrow: retrato ? 41 : 0, flexBasis: retrato ? 0 : 'auto', minHeight: alturaBotoes,
          }]}>
            <View style={[estilos.metade, estilos.grupo]}>{direcional}</View>
            <View style={[estilos.metade, estilos.grupo]}>{letras}</View>
          </View>
          <View style={[estilos.linha, estilos.centralizar, {
            gap: espacoHorizontal, flexGrow: retrato ? 9 : 0, flexBasis: retrato ? 0 : 'auto', minHeight: tamanhoAnalogico,
          }]}>
            <View style={[estilos.metade, estilos.grupo]}>{analogico('E')}</View>
            <View style={[estilos.metade, estilos.grupo]}>{analogico('D')}</View>
          </View>
          <View style={{ justifyContent: 'center', flexGrow: retrato ? 14 : 0, flexBasis: retrato ? 0 : 'auto', minHeight: 2 * rem }}>{rodape}</View>
        </View>
      )}
      {mensagem && (
        <Text accessibilityLiveRegion="polite" onLayout={({ nativeEvent }) => atualizarAlturaMensagem(nativeEvent.layout.height)} style={[
          estilos.mensagem, { paddingHorizontal: rem / 2, paddingTop: rem / 2, maxWidth: 28 * rem, fontSize: 0.875 * rem, lineHeight: 1.25 * rem },
        ]}>
          {mensagem}
        </Text>
      )}
    </ScrollView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { alignItems: 'center', justifyContent: 'center' },
  linha: { flexDirection: 'row' },
  metade: { flex: 1 },
  grupo: { alignItems: 'center' },
  centralizar: { alignItems: 'center' },
  botaoAzul: { backgroundColor: cores.azul, borderRadius: 999 },
  textoBotao: { color: cores.amarelo, fontWeight: '700', includeFontPadding: false, textAlign: 'center' },
  mensagem: { color: cores.vermelhoTexto, includeFontPadding: false, textAlign: 'center' },
})
