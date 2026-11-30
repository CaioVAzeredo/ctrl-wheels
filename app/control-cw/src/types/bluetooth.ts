export type DispositivoBluetooth = {
  id: string
  nome: string
}

export type CaracteristicaBluetooth = EventTarget & {
  readonly properties: { readonly write: boolean; readonly read: boolean; readonly notify: boolean }
  readonly value?: DataView
  readValue: () => Promise<DataView>
  startNotifications: () => Promise<unknown>
  writeValueWithResponse: (valor: BufferSource) => Promise<void>
}

export type DispositivoBluetoothNativo = EventTarget & {
  readonly id: string
  readonly name?: string
  readonly gatt?: {
    readonly connected: boolean
    connect: () => Promise<unknown>
    disconnect: () => void
    getPrimaryService: (uuid: string) => Promise<{
      getCharacteristic: (uuid: string) => Promise<CaracteristicaBluetooth>
    }>
  }
}

export type AdaptadorBluetooth = {
  requestDevice: (opcoes: { acceptAllDevices: true; optionalServices: string[] }) => Promise<DispositivoBluetoothNativo>
  getDevices?: () => Promise<DispositivoBluetoothNativo[]>
}

export type ConexaoBluetoothAtiva = {
  acompanharBateria: (aoReceber: (nivel: number) => void) => void
  enviar: (texto: string, canal?: string) => Promise<void>
  fechar: () => void
}

export type EstadoBluetooth = {
  encontrados: DispositivoBluetooth[]
  pareados: DispositivoBluetooth[]
  conectado: DispositivoBluetooth | null
  nivelBateria: number | undefined
  indisponibilidade: string | null
  mensagem: string | null
  operacao: 'buscando' | 'conectando' | null
  procurar: () => Promise<void>
  parear: (id: string) => void
  removerPareado: (id: string) => void
  conectar: (id: string) => Promise<void>
  desconectar: () => void
  enviarComando: (comando: string, canal?: string) => Promise<void>
}
