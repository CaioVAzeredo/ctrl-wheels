import type { AdaptadorBluetooth, DispositivoBluetooth, DispositivoBluetoothNativo } from '../types/bluetooth'

const chavePareados = 'ctrl-wheels.bluetooth.pareados'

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

export async function abrirConexaoBluetooth(dispositivo: DispositivoBluetoothNativo, aoDesconectar: () => void) {
  const servidor = dispositivo.gatt
  if (!servidor) {
    throw new Error('O dispositivo selecionado não oferece uma conexão GATT.')
  }

  await servidor.connect()
  if (!servidor.connected) {
    throw new Error('O dispositivo encerrou a conexão durante a tentativa.')
  }

  function tratarDesconexao() {
    dispositivo.removeEventListener('gattserverdisconnected', tratarDesconexao)
    aoDesconectar()
  }

  dispositivo.addEventListener('gattserverdisconnected', tratarDesconexao)

  return function fecharConexao() {
    dispositivo.removeEventListener('gattserverdisconnected', tratarDesconexao)
    if (servidor.connected) servidor.disconnect()
  }
}
