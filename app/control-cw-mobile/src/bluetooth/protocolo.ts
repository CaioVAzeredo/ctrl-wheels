import { fromByteArray, toByteArray } from 'base64-js'
import type { Device, Subscription } from 'react-native-ble-plx'

export const servicoControle = 'e7c0a5fd-a9ab-491e-8354-22c7210be223'
const caracteristicaControle = 'c6b9bd08-c53b-4533-922d-74dfbc6caeb1'
const servicoBateria = '0000180f-0000-1000-8000-00805f9b34fb'
const caracteristicaBateria = '00002a19-0000-1000-8000-00805f9b34fb'

export type DispositivoBluetooth = { id: string; nome: string }
export type EnviarComando = (comando: string, canal?: string) => Promise<void>

export function criarSessao(dispositivo: Device, aoReceberBateria: (nivel: number) => void) {
  let ativa = true
  let bateria: Subscription | undefined
  let fila = Promise.resolve()
  const pendentes = new Map<string, { texto: string; envio: Promise<void> }>()

  function publicarBateria(valor: string | null) {
    if (!ativa || !valor) return

    const bytes = toByteArray(valor)
    if (bytes.length === 1 && bytes[0] <= 100) aoReceberBateria(bytes[0])
  }

  fila = fila.then(async () => {
    if (!ativa) return
    const caracteristicas = await dispositivo.characteristicsForService(servicoBateria)
    const nivel = caracteristicas.find((item) => item.uuid.toLowerCase() === caracteristicaBateria)
    if (!ativa || !nivel) return

    let notificacoes = 0
    if (nivel.isNotifiable) {
      bateria = dispositivo.monitorCharacteristicForService(servicoBateria, caracteristicaBateria, (erro, leitura) => {
        if (!erro && leitura) {
          notificacoes += 1
          publicarBateria(leitura.value)
        }
      })
    }
    const antesDaLeitura = notificacoes
    if (nivel.isReadable) {
      const leitura = await dispositivo.readCharacteristicForService(servicoBateria, caracteristicaBateria)
      if (notificacoes === antesDaLeitura) publicarBateria(leitura.value)
    }
  }).catch(() => {
    // O controle também funciona com firmwares sem o serviço de bateria.
  })

  const enviar: EnviarComando = (texto, canal) => {
    const anterior = canal === undefined ? undefined : pendentes.get(canal)
    if (anterior) {
      anterior.texto = texto
      return anterior.envio
    }

    const pendente = { texto, envio: Promise.resolve() }
    pendente.envio = fila.then(async () => {
      if (canal !== undefined) pendentes.delete(canal)
      if (!ativa) return

      const bytes = Uint8Array.from(pendente.texto, (caractere) => caractere.charCodeAt(0))
      await dispositivo.writeCharacteristicWithResponseForService(
        servicoControle, caracteristicaControle, fromByteArray(bytes),
      )
    })
    if (canal !== undefined) pendentes.set(canal, pendente)
    fila = pendente.envio.catch(() => {})
    return pendente.envio
  }

  function encerrar() {
    ativa = false
    bateria?.remove()
    pendentes.clear()
  }

  return { enviar, encerrar }
}
