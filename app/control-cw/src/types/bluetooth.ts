export type DispositivoBluetooth = {
  id: string
  nome: string
}

export type DispositivoBluetoothNativo = EventTarget & {
  readonly id: string
  readonly name?: string
  readonly gatt?: {
    readonly connected: boolean
    connect: () => Promise<unknown>
    disconnect: () => void
  }
}

export type AdaptadorBluetooth = {
  requestDevice: (opcoes: { acceptAllDevices: true }) => Promise<DispositivoBluetoothNativo>
  getDevices?: () => Promise<DispositivoBluetoothNativo[]>
}

export type EstadoBluetooth = {
  encontrados: DispositivoBluetooth[]
  pareados: DispositivoBluetooth[]
  conectado: DispositivoBluetooth | null
  indisponibilidade: string | null
  mensagem: string | null
  operacao: 'buscando' | 'conectando' | null
  procurar: () => Promise<void>
  parear: (id: string) => void
  removerPareado: (id: string) => void
  conectar: (id: string) => Promise<void>
  desconectar: () => void
}
