import type { FaixaBateria } from './bateria'
import type { DispositivoBluetooth } from './bluetooth'

export type PropriedadesConexao = {
  dispositivosEncontrados?: DispositivoBluetooth[]
  bluetoothConectado: boolean
  abrirControle: () => void
}

export type PropriedadesControle = {
  bluetoothConectado: boolean
  nivelBateria?: number
  faixaBateria?: FaixaBateria
  abrirConexao: () => void
}
