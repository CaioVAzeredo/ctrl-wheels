import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { BackHandler, StyleSheet, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView, initialWindowMetrics } from 'react-native-safe-area-context'
import { useBluetooth } from './bluetooth/useBluetooth'
import Conexao from './Conexao'
import Controle from './Controle'
import { cores } from './tema'

function Telas() {
  const bluetooth = useBluetooth()
  const [pagina, atualizarPagina] = useState<'conexao' | 'controle'>('conexao')
  const [tamanho, atualizarTamanho] = useState({ largura: 0, altura: 0 })

  useEffect(() => {
    const handler = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pagina !== 'controle') return false
      atualizarPagina('conexao')
      return true
    })
    return () => handler.remove()
  }, [pagina])

  return (
    <SafeAreaView style={estilos.tela}>
      <StatusBar style="light" hidden={pagina === 'controle'} animated={false} />
      <View style={estilos.area} onLayout={({ nativeEvent }) => {
        const { width, height } = nativeEvent.layout
        atualizarTamanho({ largura: width, altura: height })
      }}>
        {tamanho.largura > 0 && (pagina === 'conexao'
          ? <Conexao {...tamanho} bluetooth={bluetooth} abrirControle={() => {
            bluetooth.pararBusca()
            atualizarPagina('controle')
          }} />
          : (
            <Controle
              {...tamanho}
              conectado={bluetooth.conectado !== null}
              nivelBateria={bluetooth.nivelBateria}
              mensagem={bluetooth.mensagem}
              enviarComando={bluetooth.enviarComando}
              abrirConexao={() => atualizarPagina('conexao')}
            />
          ))}
      </View>
    </SafeAreaView>
  )
}

export default function App() {
  return <SafeAreaProvider initialMetrics={initialWindowMetrics}><Telas /></SafeAreaProvider>
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  area: { flex: 1, width: '100%', maxWidth: 1126, alignSelf: 'center' },
})
