import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Polygon } from 'react-native-svg';
import Analogico from '../../components/analogico';
import Botao from '../../components/botao';
import IconeBluetooth from '../../components/icone-bluetooth';
import IndicadorBateria from '../../components/indicador-bateria';
import Logo from '../../components/logo';
import { useBotaoPressionado } from '../../hooks/useBotaoPressionado';
import { useNavegacao } from '../../hooks/useNavegacao';
import { cores } from '../../paleta';
import type { PropriedadesControle } from '../../types/paginas';

function limitar(valor: number, minimo: number, maximo: number) {
  return Math.min(maximo, Math.max(minimo, valor));
}

function calcularMedidas(largura: number, altura: number) {
  const escala = largura > 1024 ? 18 : 16;
  const retrato = altura >= largura;
  const paisagem = !retrato && largura >= 30 * escala;
  const paisagemBaixa = paisagem && altura <= 26 * escala;
  let botao = limitar(largura * 0.071, 2.625 * escala, 4 * escala);
  let analogico = limitar(largura * 0.12, 4.25 * escala, 7 * escala);
  let logo = (largura >= 640 ? 6 : 5) * escala;
  let espacoVertical = (paisagem ? 0.75 : 1) * escala;

  if (retrato) {
    botao = limitar(Math.min(largura * 0.115, altura * 0.065), 2.375 * escala, 3.125 * escala);
    analogico = limitar(Math.min(largura * 0.17, altura * 0.09), 3.25 * escala, 5 * escala);
    logo = limitar(Math.min(largura * 0.27, altura * 0.15), 5 * escala, 7 * escala);
    espacoVertical = limitar(altura * 0.012, escala / 4, 0.75 * escala);
  } else if (paisagemBaixa) {
    botao = limitar(altura * 0.16, 1.75 * escala, 3.5 * escala);
    analogico = limitar(altura * 0.26, 2.25 * escala, 5 * escala);
    logo = limitar(altura * 0.30, 2.25 * escala, 5.5 * escala);
    espacoVertical = limitar(altura * 0.02, escala / 4, 0.75 * escala);
  }

  return {
    escala, retrato, paisagem, botao, analogico, logo, espacoVertical,
    alturaBarra: (paisagemBaixa ? 1 : 1.75) * escala,
    letra: paisagemBaixa ? botao * 0.72 : limitar(largura * 0.05, 1.5 * escala, 2.6 * escala),
    margemHorizontal: (largura >= 640 ? 1.5 : 1) * escala,
    margemVertical: paisagemBaixa ? limitar(altura * 0.025, escala / 4, 0.75 * escala) : 1.25 * escala,
    espacoHorizontal: (paisagem ? 1 : 0.5) * escala,
  };
}

export default function Controle({
  bluetoothConectado = false, mensagemBluetooth, nivelBateria, faixaBateria, enviarComando,
}: PropriedadesControle) {
  const { voltarPara } = useNavegacao();
  const [{ largura, altura }, atualizarArea] = useState({ largura: 0, altura: 0 });
  const [alturaMensagem, atualizarAlturaMensagem] = useState(0);
  const freio = useBotaoPressionado(
    () => void enviarComando?.('FREIO_ON'),
    () => void enviarComando?.('FREIO_OFF'),
    () => {
      void enviarComando?.('ANALOG E 0 0', 'E');
      void enviarComando?.('FREIO_OFF');
    },
  );
  const lampejo = useBotaoPressionado(
    () => void enviarComando?.('LAMPEJO_ON'),
    () => void enviarComando?.('LAMPEJO_OFF'),
  );
  const medidas = calcularMedidas(largura, altura);
  const { escala, retrato, paisagem, espacoHorizontal, espacoVertical } = medidas;
  const larguraLayout = Math.min(largura - medidas.margemHorizontal * 2, 64 * escala);
  const colunaPaisagem = (larguraLayout - 2 * espacoHorizontal) / 3.6;
  const espacoBotoes = escala / 4;
  const alturaBotoes = medidas.botao * 3 + espacoBotoes * 2;
  const alturaPainel = medidas.logo + medidas.alturaBarra + 1.25 * escala;
  const alturaRodape = 2 * escala;
  const alturaComplementos = 2 * medidas.margemVertical + (mensagemBluetooth ? alturaMensagem : 0);
  const alturaMinima = alturaPainel + alturaBotoes + medidas.analogico + alturaRodape + 3 * espacoVertical;
  const alturaRetrato = limitar(Math.max(altura, 30 * escala) - alturaComplementos, alturaMinima, 54 * escala);
  const alturaLayout = retrato ? alturaRetrato : paisagem
    ? Math.max(alturaBotoes, alturaPainel) + Math.max(medidas.analogico, alturaRodape) + espacoVertical
    : alturaMinima;
  const tamanhoBotao = { width: medidas.botao, height: medidas.botao };
  const margemDePressao = Math.max(largura, altura);

  function seta(rotulo: string, rotacao: number, comando?: string) {
    const lado = medidas.botao * 0.88;
    return (
      <Botao
        accessibilityLabel={rotulo}
        style={tamanhoBotao}
        {...(comando ? { onPress: () => void enviarComando?.(comando) } : { ...lampejo, pressRetentionOffset: margemDePressao })}
      >
        <Svg width={lado} height={lado} viewBox="0 0 100 100" style={{ transform: [{ rotate: `${rotacao}deg` }] }}>
          <Polygon points="50,8 100,86 0,86" fill={cores.azulControles} />
        </Svg>
      </Botao>
    );
  }

  function letra(valor: 'A' | 'X' | 'Y' | 'B') {
    const ehFreio = valor === 'B';
    return (
      <Botao
        accessibilityLabel={ehFreio ? 'Freio (B)' : valor}
        style={[estilos.azul, tamanhoBotao]}
        {...(ehFreio ? { ...freio, pressRetentionOffset: margemDePressao } : { onPress: () => void enviarComando?.(valor) })}
      >
        <Text style={[estilos.textoBotao, { fontSize: medidas.letra, lineHeight: medidas.letra }]}>{valor}</Text>
      </Botao>
    );
  }

  function analogico(lado: 'E' | 'D') {
    return (
      <Analogico
        nome={lado === 'E' ? 'Analógico esquerdo' : 'Analógico direito'}
        tamanho={medidas.analogico}
        borda={escala / 4}
        aoMover={enviarComando && ((horizontal, vertical) => {
          void enviarComando(`ANALOG ${lado} ${horizontal} ${vertical}`, lado);
        })}
      />
    );
  }

  const painel = (
    <View style={[estilos.grupo, { width: '100%', maxWidth: 28 * escala }]}>
      <Logo tamanho={medidas.logo} />
      <IndicadorBateria nivel={nivelBateria} faixa={faixaBateria} altura={medidas.alturaBarra} escala={escala} />
    </View>
  );

  const direcional = (
    <View style={[estilos.grupo, { gap: espacoBotoes }]}>
      {seta('Luz alta', 0, 'LUZ_ALTA')}
      <View style={[estilos.linha, { gap: espacoBotoes }]}>
        {seta('Esquerda', -90, 'ESQUERDA')}
        <Botao accessibilityLabel="Botão central do direcional" style={tamanhoBotao} onPress={() => void enviarComando?.('CENTRO')}>
          <View style={[estilos.azul, { width: '65%', height: '65%' }]} />
        </Botao>
        {seta('Direita', 90, 'DIREITA')}
      </View>
      {seta('Lampejo de luz alta', 180)}
    </View>
  );

  const letras = (
    <View style={[estilos.grupo, { gap: espacoBotoes }]}>
      {letra('A')}
      <View style={[estilos.linha, { gap: medidas.botao + 2 * espacoBotoes }]}>{letra('X')}{letra('Y')}</View>
      {letra('B')}
    </View>
  );

  const rodape = (
    <View style={[estilos.linha, estilos.rodape, { gap: 0.75 * escala }]}>
      <Botao
        style={[estilos.azul, { paddingHorizontal: 0.75 * escala, paddingVertical: escala / 4 }]}
        onPress={() => {
          void enviarComando?.('OPTIONS');
          voltarPara('/');
        }}
      >
        <Text style={[estilos.textoBotao, { fontSize: 0.875 * escala, lineHeight: 0.875 * escala }]}>OPTIONS</Text>
      </Botao>
      <View accessible accessibilityLabel={bluetoothConectado ? 'Bluetooth conectado' : 'Bluetooth desconectado'}>
        <IconeBluetooth
          largura={1.25 * escala}
          altura={alturaRodape}
          cor={bluetoothConectado ? cores.verdeFundo : cores.vermelhoFundo}
        />
      </View>
    </View>
  );

  return (
    <SafeAreaView style={estilos.tela}>
      <StatusBar hidden />
      <GestureHandlerRootView style={estilos.tela} onLayout={({ nativeEvent }) => {
        const { width, height } = nativeEvent.layout;
        atualizarArea({ largura: width, altura: height });
      }}>
        {larguraLayout > 0 && altura > 0 && (
          <ScrollView
            bounces={false}
            scrollEnabled={alturaLayout + alturaComplementos > altura + 1}
            contentContainerStyle={[
              estilos.conteudo,
              { minHeight: altura, paddingHorizontal: medidas.margemHorizontal, paddingVertical: medidas.margemVertical },
            ]}
          >
            {paisagem ? (
              <View style={{ width: larguraLayout, gap: espacoVertical }}>
                <View style={[estilos.linha, { gap: espacoHorizontal }]}>
                  <View style={{ width: colunaPaisagem }}>{direcional}</View>
                  <View style={[estilos.grupo, { width: colunaPaisagem * 1.6 }]}>{painel}</View>
                  <View style={{ width: colunaPaisagem }}>{letras}</View>
                </View>
                <View style={[estilos.linha, { gap: espacoHorizontal }]}>
                  <View style={{ width: colunaPaisagem, alignItems: 'flex-end', transform: [{ translateX: 0.75 * escala }] }}>{analogico('E')}</View>
                  <View style={{ width: colunaPaisagem * 1.6, justifyContent: 'flex-end' }}>{rodape}</View>
                  <View style={{ width: colunaPaisagem, transform: [{ translateX: -0.75 * escala }] }}>{analogico('D')}</View>
                </View>
              </View>
            ) : (
              <View style={{ width: larguraLayout, height: retrato ? alturaRetrato : undefined, gap: espacoVertical }}>
                <View style={[estilos.grupo, estilos.centralizar, { minHeight: alturaPainel }, retrato && { flexGrow: 36, flexBasis: 0 }]}>
                  {painel}
                </View>
                <View style={[estilos.linha, estilos.centralizar, { minHeight: alturaBotoes, gap: espacoHorizontal }, retrato && { flexGrow: 41, flexBasis: 0 }]}>
                  <View style={estilos.metade}>{direcional}</View>
                  <View style={estilos.metade}>{letras}</View>
                </View>
                <View style={[estilos.linha, estilos.centralizar, { minHeight: medidas.analogico, gap: espacoHorizontal }, retrato && { flexGrow: 9, flexBasis: 0 }]}>
                  <View style={[estilos.metade, estilos.grupo]}>{analogico('E')}</View>
                  <View style={[estilos.metade, estilos.grupo]}>{analogico('D')}</View>
                </View>
                <View style={[estilos.centralizar, { minHeight: alturaRodape }, retrato && { flexGrow: 14, flexBasis: 0 }]}>
                  {rodape}
                </View>
              </View>
            )}
            {mensagemBluetooth && (
              <Text
                accessibilityLiveRegion="polite"
                onLayout={({ nativeEvent }) => atualizarAlturaMensagem(nativeEvent.layout.height)}
                style={[estilos.mensagem, { maxWidth: 28 * escala, paddingTop: escala / 2, paddingHorizontal: escala / 2, fontSize: 0.875 * escala, lineHeight: 1.25 * escala }]}
              >
                {mensagemBluetooth}
              </Text>
            )}
          </ScrollView>
        )}
      </GestureHandlerRootView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundoApp },
  conteudo: { alignItems: 'center', justifyContent: 'center' },
  grupo: { alignItems: 'center' },
  linha: { flexDirection: 'row' },
  metade: { flex: 1 },
  centralizar: { justifyContent: 'center', alignItems: 'center' },
  rodape: { alignItems: 'center', justifyContent: 'center' },
  azul: { backgroundColor: cores.azulControles, borderRadius: 999 },
  textoBotao: { color: cores.amareloTexto, fontWeight: '700', includeFontPadding: false, textAlign: 'center' },
  mensagem: { color: cores.vermelhoTexto, includeFontPadding: false, textAlign: 'center' },
});
