import type { FaixaBateria } from './bateria'
import type { EstadoBluetooth } from './bluetooth'

export type PropriedadesConexao = {
  bluetooth: EstadoBluetooth
  abrirControle: () => void
}

export type PropriedadesControle = {
  bluetoothConectado: boolean
  mensagemBluetooth: string | null
  enviarComando: EstadoBluetooth['enviarComando']
  nivelBateria?: number
  faixaBateria?: FaixaBateria
  abrirConexao: () => void
}
