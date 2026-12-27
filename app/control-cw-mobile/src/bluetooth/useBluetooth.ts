import AsyncStorage from '@react-native-async-storage/async-storage'
import { useEffect, useRef, useState } from 'react'
import { PermissionsAndroid, Platform } from 'react-native'
import { BleManager, State } from 'react-native-ble-plx'
import type { Subscription } from 'react-native-ble-plx'
import { criarSessao } from './protocolo'
import type { DispositivoBluetooth, EnviarComando } from './protocolo'

const chavePareados = 'ctrl-wheels.bluetooth.pareados'

type Conexao = {
  id: string
  sessao?: ReturnType<typeof criarSessao>
  observador?: Subscription
}

async function pedirPermissoes() {
  if (Platform.OS !== 'android') return true

  const lista = Number(Platform.Version) >= 31
    ? [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT]
    : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION]
  const respostas = await PermissionsAndroid.requestMultiple(lista)
  return lista.every((permissao) => respostas[permissao] === PermissionsAndroid.RESULTS.GRANTED)
}

export function useBluetooth() {
  const gerenciador = useRef<BleManager | null>(null)
  const busca = useRef<{ tempo?: ReturnType<typeof setTimeout> } | null>(null)
  const conexao = useRef<Conexao | null>(null)
  const listaPareados = useRef<DispositivoBluetooth[]>([])
  const [encontrados, atualizarEncontrados] = useState<DispositivoBluetooth[]>([])
  const [pareados, atualizarPareados] = useState<DispositivoBluetooth[]>([])
  const [conectado, atualizarConectado] = useState<DispositivoBluetooth | null>(null)
  const [nivelBateria, atualizarNivelBateria] = useState<number>()
  const [mensagem, atualizarMensagem] = useState<string | null>(null)
  const [indisponibilidade, atualizarIndisponibilidade] = useState<string | null>(null)
  const [operacao, atualizarOperacao] = useState<'buscando' | 'conectando' | null>(null)

  useEffect(() => {
    let montado = true
    void AsyncStorage.getItem(chavePareados).then((valor) => {
      if (!montado || !valor) return
      const dados: unknown = JSON.parse(valor)
      if (Array.isArray(dados)) {
        listaPareados.current = dados.filter((item) => item && typeof item.id === 'string' && typeof item.nome === 'string')
        atualizarPareados(listaPareados.current)
      }
    }).catch(() => {})

    try {
      gerenciador.current = new BleManager()
    } catch {
      atualizarIndisponibilidade('Bluetooth indisponível. Abra o app em uma build de desenvolvimento.')
    }

    return () => {
      montado = false
      const ativa = conexao.current
      conexao.current = null
      ativa?.observador?.remove()
      ativa?.sessao?.encerrar()
      if (busca.current) clearTimeout(busca.current.tempo)
      busca.current = null
      const instancia = gerenciador.current
      gerenciador.current = null
      void instancia?.destroy().catch(() => {})
    }
  }, [])

  function pararBusca() {
    if (!busca.current) return
    clearTimeout(busca.current.tempo)
    busca.current = null
    void gerenciador.current?.stopDeviceScan().catch(() => {})
    atualizarOperacao(null)
  }

  async function procurar() {
    const instancia = gerenciador.current
    if (!instancia || busca.current || conexao.current) return

    const tentativa: { tempo?: ReturnType<typeof setTimeout> } = {}
    busca.current = tentativa
    atualizarMensagem(null)
    atualizarEncontrados([])
    atualizarOperacao('buscando')

    try {
      if (!await pedirPermissoes()) throw new Error('Permita o acesso ao Bluetooth para procurar dispositivos.')
      if (await instancia.state() !== State.PoweredOn) throw new Error('Ative o Bluetooth para procurar dispositivos.')
      if (busca.current !== tentativa) return

      tentativa.tempo = setTimeout(pararBusca, 10000)
      await instancia.startDeviceScan(null, null, (erro, dispositivo) => {
        if (busca.current !== tentativa) return
        if (erro) {
          pararBusca()
          atualizarMensagem(erro.message)
          return
        }
        if (!dispositivo || listaPareados.current.some((item) => item.id === dispositivo.id)) return

        const encontrado = { id: dispositivo.id, nome: dispositivo.name ?? dispositivo.localName ?? 'Dispositivo sem nome' }
        atualizarEncontrados((anteriores) => {
          const anterior = anteriores.find((item) => item.id === encontrado.id)
          if (!anterior) return [...anteriores, encontrado]
          if (anterior.nome === 'Dispositivo sem nome') {
            return anteriores.map((item) => item.id === encontrado.id ? encontrado : item)
          }
          return anteriores
        })
      })
    } catch (erro) {
      if (busca.current !== tentativa) return
      pararBusca()
      atualizarMensagem(erro instanceof Error ? erro.message : 'Não foi possível procurar dispositivos.')
    }
  }

  function salvarPareados(dispositivos: DispositivoBluetooth[]) {
    listaPareados.current = dispositivos
    atualizarPareados(dispositivos)
    void AsyncStorage.setItem(chavePareados, JSON.stringify(dispositivos)).catch(() => {})
  }

  function parear(id: string) {
    const dispositivo = encontrados.find((item) => item.id === id)
    if (!dispositivo || listaPareados.current.some((item) => item.id === id)) return
    pararBusca()
    salvarPareados([...listaPareados.current, dispositivo])
    atualizarEncontrados((anteriores) => anteriores.filter((item) => item.id !== id))
  }

  function limparConexao() {
    const anterior = conexao.current
    conexao.current = null
    anterior?.observador?.remove()
    anterior?.sessao?.encerrar()
    atualizarConectado(null)
    atualizarNivelBateria(undefined)
    atualizarOperacao(null)
    return anterior
  }

  function desconectar() {
    const anterior = limparConexao()
    atualizarMensagem(null)
    if (anterior) void gerenciador.current?.cancelDeviceConnection(anterior.id).catch(() => {})
  }

  async function conectar(id: string) {
    const instancia = gerenciador.current
    const dispositivo = listaPareados.current.find((item) => item.id === id)
    if (!instancia || !dispositivo || conexao.current) return

    pararBusca()
    atualizarOperacao('conectando')
    atualizarMensagem(null)
    const tentativa: Conexao = { id }
    conexao.current = tentativa
    try {
      if (!await pedirPermissoes()) throw new Error('Permita o acesso ao Bluetooth para conectar.')
      if (conexao.current !== tentativa) return

      const nativo = await instancia.connectToDevice(id, { timeout: 10000 })
      if (conexao.current !== tentativa) return
      tentativa.observador = instancia.onDeviceDisconnected(id, () => {
        if (conexao.current !== tentativa) return
        limparConexao()
        atualizarMensagem('A conexão Bluetooth foi perdida. Você pode conectar novamente.')
      })
      const pronto = await nativo.discoverAllServicesAndCharacteristics()
      if (conexao.current !== tentativa) return

      tentativa.sessao = criarSessao(pronto, atualizarNivelBateria)
      atualizarConectado(dispositivo)
      atualizarOperacao(null)
    } catch (erro) {
      if (conexao.current !== tentativa) return
      limparConexao()
      void instancia.cancelDeviceConnection(id).catch(() => {})
      const detalhe = erro instanceof Error ? ` ${erro.message}` : ''
      atualizarMensagem(`Não foi possível conectar a ${dispositivo.nome}.${detalhe}`)
    }
  }

  function removerPareado(id: string) {
    if (conexao.current?.id === id) desconectar()
    salvarPareados(listaPareados.current.filter((item) => item.id !== id))
  }

  const enviarComando: EnviarComando = async (comando, canal) => {
    const ativa = conexao.current
    if (!ativa?.sessao) return
    try {
      await ativa.sessao.enviar(comando, canal)
      if (conexao.current === ativa) atualizarMensagem(null)
    } catch {
      if (conexao.current === ativa) atualizarMensagem(`Não foi possível enviar o botão ${comando}.`)
    }
  }

  return {
    encontrados, pareados, conectado, nivelBateria, mensagem, indisponibilidade, operacao,
    procurar, parear, conectar, desconectar, removerPareado, pararBusca, enviarComando,
  }
}

export type EstadoBluetooth = ReturnType<typeof useBluetooth>
