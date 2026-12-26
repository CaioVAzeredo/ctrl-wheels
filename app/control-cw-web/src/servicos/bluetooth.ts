import type { AdaptadorBluetooth, CaracteristicaBluetooth, ConexaoBluetoothAtiva, DispositivoBluetooth, DispositivoBluetoothNativo } from '../types/bluetooth'

const chavePareados = 'ctrl-wheels.bluetooth.pareados'
const uuidServicoTeste = 'e7c0a5fd-a9ab-491e-8354-22c7210be223'
const uuidCaracteristicaTeste = 'c6b9bd08-c53b-4533-922d-74dfbc6caeb1'
const servicoBateria = 'battery_service'
const caracteristicaNivelBateria = 'battery_level'

export function carregarDispositivosPareados(): DispositivoBluetooth[] {
  try {
    const dados = window.localStorage.getItem(chavePareados)
    const lista = dados ? JSON.parse(dados) : []
    if (!Array.isArray(lista)) return []

    return lista.filter((item) => item && typeof item.id === 'string' && typeof item.nome === 'string')
  } catch {
    return []
  }
}

export function salvarDispositivosPareados(dispositivos: DispositivoBluetooth[]) {
  try {
    window.localStorage.setItem(chavePareados, JSON.stringify(dispositivos))
  } catch {
    // O pareamento continua disponível nesta sessão se o navegador bloquear o armazenamento.
  }
}

export function detectarBluetooth() {
  if (!window.isSecureContext) {
    return { adaptador: null, indisponibilidade: 'Abra o app por HTTPS ou localhost para usar Bluetooth.' }
  }

  const navegador: Navigator & { bluetooth?: AdaptadorBluetooth } = navigator
  if (!navegador.bluetooth) {
    return { adaptador: null, indisponibilidade: 'Web Bluetooth indisponível neste navegador. No Windows, tente pelo Chrome.' }
  }

  return { adaptador: navegador.bluetooth, indisponibilidade: null }
}

export function solicitarDispositivoBluetooth(adaptador: AdaptadorBluetooth) {
  return adaptador.requestDevice({ acceptAllDevices: true, optionalServices: [uuidServicoTeste, servicoBateria] })
}

export async function abrirConexaoBluetooth(
  dispositivo: DispositivoBluetoothNativo, aoDesconectar: () => void,
): Promise<ConexaoBluetoothAtiva> {
  const servidor = dispositivo.gatt
  if (!servidor) {
    throw new Error('O dispositivo selecionado não oferece uma conexão GATT.')
  }

  await servidor.connect()
  if (!servidor.connected) {
    throw new Error('O dispositivo encerrou a conexão durante a tentativa.')
  }

  let ativa = true
  let caracteristica: CaracteristicaBluetooth | undefined
  let fila = Promise.resolve()
  let removerOuvinteBateria: (() => void) | undefined
  const pendentesPorCanal = new Map<string, { comando: { texto: string }; envio: Promise<void> }>()
  const codificador = new TextEncoder()

  function encerrarSessao() {
    ativa = false
    dispositivo.removeEventListener('gattserverdisconnected', tratarDesconexao)
    removerOuvinteBateria?.()
  }

  function tratarDesconexao() {
    encerrarSessao()
    aoDesconectar()
  }

  dispositivo.addEventListener('gattserverdisconnected', tratarDesconexao)

  const fechar = () => {
    encerrarSessao()
    if (servidor.connected) servidor.disconnect()
  }

  const verificarConexao = () => {
    if (!ativa || !servidor.connected) throw new Error('A conexão Bluetooth foi encerrada.')
  }

  const acompanharBateria = (aoReceber: (nivel: number) => void) => {
    fila = fila.then(async () => {
      verificarConexao()
      const servico = await servidor.getPrimaryService(servicoBateria)
      verificarConexao()
      const nivelBateria = await servico.getCharacteristic(caracteristicaNivelBateria)
      verificarConexao()

      let atualizacoesRecebidas = 0
      const publicarNivel = (valor?: DataView) => {
        if (!ativa || !servidor.connected || valor?.byteLength !== 1) return

        const nivel = valor.getUint8(0)
        if (nivel > 100) return

        atualizacoesRecebidas += 1
        aoReceber(nivel)
      }

      if (nivelBateria.properties.notify) {
        const aoMudarNivel = () => publicarNivel(nivelBateria.value)
        nivelBateria.addEventListener('characteristicvaluechanged', aoMudarNivel)
        removerOuvinteBateria = () => nivelBateria.removeEventListener('characteristicvaluechanged', aoMudarNivel)
        await nivelBateria.startNotifications().catch(() => {
          removerOuvinteBateria?.()
          removerOuvinteBateria = undefined
        })
      }

      verificarConexao()
      if (nivelBateria.properties.read) {
        const atualizacoesAntesDaLeitura = atualizacoesRecebidas
        const valor = await nivelBateria.readValue()
        if (atualizacoesAntesDaLeitura === atualizacoesRecebidas) publicarNivel(valor)
      }
    }).catch(() => {
      // O controle continua disponível quando o serviço de bateria não pode ser lido.
    })
  }

  const enviar = (texto: string, canal?: string) => {
    const pendente = canal === undefined ? undefined : pendentesPorCanal.get(canal)
    if (pendente) {
      pendente.comando.texto = texto
      return pendente.envio
    }

    const comando = { texto }
    const envio = fila.then(async () => {
      if (canal !== undefined) pendentesPorCanal.delete(canal)
      verificarConexao()
      if (!caracteristica) {
        const servico = await servidor.getPrimaryService(uuidServicoTeste)
        verificarConexao()
        const encontrada = await servico.getCharacteristic(uuidCaracteristicaTeste)
        if (!encontrada.properties.write) {
          throw new Error('Grave o sketch de teste com a característica BLE de escrita.')
        }
        caracteristica = encontrada
      }

      verificarConexao()
      await caracteristica.writeValueWithResponse(codificador.encode(comando.texto))
    })
    if (canal !== undefined) pendentesPorCanal.set(canal, { comando, envio })
    fila = envio.catch(() => {})
    return envio
  }

  return { acompanharBateria, enviar, fechar }
}
