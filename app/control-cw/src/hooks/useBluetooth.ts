import { useEffect, useRef, useState } from 'react'
import { abrirConexaoBluetooth, carregarDispositivosPareados, detectarBluetooth, salvarDispositivosPareados } from '../servicos/bluetooth'
import type { DispositivoBluetooth, DispositivoBluetoothNativo, EstadoBluetooth } from '../types/bluetooth'

function dadosDoDispositivo(dispositivo: DispositivoBluetoothNativo): DispositivoBluetooth {
  return { id: dispositivo.id, nome: dispositivo.name || 'Dispositivo sem nome' }
}

export function useBluetooth(): EstadoBluetooth {
  const { adaptador, indisponibilidade } = detectarBluetooth()
  const [encontrados, atualizarEncontrados] = useState<DispositivoBluetooth[]>([])
  const [pareados, atualizarPareados] = useState(carregarDispositivosPareados)
  const [conectado, atualizarConectado] = useState<DispositivoBluetooth | null>(null)
  const [mensagem, atualizarMensagem] = useState<string | null>(null)
  const [operacao, atualizarOperacao] = useState<EstadoBluetooth['operacao']>(null)
  const operacaoEmAndamento = useRef(false)
  const componenteAtivo = useRef(false)
  const fecharConexao = useRef<(() => void) | null>(null)
  const dispositivosAutorizados = useRef(new Map<string, DispositivoBluetoothNativo>())

  useEffect(() => {
    componenteAtivo.current = true
    return () => {
      componenteAtivo.current = false
      fecharConexao.current?.()
      fecharConexao.current = null
    }
  }, [])

  useEffect(() => {
    if (!adaptador?.getDevices) return

    let ativo = true
    adaptador.getDevices().then((dispositivos) => {
      if (!ativo) return

      for (const dispositivo of dispositivos) {
        if (!dispositivosAutorizados.current.has(dispositivo.id)) {
          dispositivosAutorizados.current.set(dispositivo.id, dispositivo)
        }
      }
    }).catch(() => {
      // O seletor do navegador continua disponível se as permissões anteriores não puderem ser lidas.
    })

    return () => { ativo = false }
  }, [adaptador])

  function registrarDispositivo(dispositivo: DispositivoBluetoothNativo) {
    dispositivosAutorizados.current.set(dispositivo.id, dispositivo)
    if (pareados.some((pareado) => pareado.id === dispositivo.id)) return

    atualizarEncontrados((anteriores) => {
      const dados = dadosDoDispositivo(dispositivo)
      if (anteriores.some((anterior) => anterior.id === dados.id)) {
        return anteriores.map((anterior) => anterior.id === dados.id ? dados : anterior)
      }
      return [...anteriores, dados]
    })
  }

  async function procurar() {
    if (!adaptador || operacaoEmAndamento.current || fecharConexao.current) return

    operacaoEmAndamento.current = true
    atualizarOperacao('buscando')
    atualizarMensagem(null)
    try {
      const dispositivo = await adaptador.requestDevice({ acceptAllDevices: true })
      if (!componenteAtivo.current) return

      registrarDispositivo(dispositivo)
    } catch (erro) {
      if (!componenteAtivo.current) return

      atualizarMensagem(erro instanceof DOMException && erro.name === 'NotFoundError'
        ? 'Nenhum dispositivo foi selecionado. Confira se o ESP32 está ligado e anunciando por BLE.'
        : 'A busca Bluetooth falhou. Confira se o Bluetooth está ligado e permitido no navegador.')
    } finally {
      operacaoEmAndamento.current = false
      if (componenteAtivo.current) atualizarOperacao(null)
    }
  }

  function parear(id: string) {
    const dispositivo = encontrados.find((encontrado) => encontrado.id === id)
    if (!dispositivo || operacaoEmAndamento.current) return

    const novaLista = [...pareados, dispositivo]
    salvarDispositivosPareados(novaLista)
    atualizarPareados(novaLista)
    atualizarEncontrados((anteriores) => anteriores.filter((anterior) => anterior.id !== id))
    atualizarMensagem(null)
  }

  async function conectar(id: string) {
    if (!adaptador || operacaoEmAndamento.current || fecharConexao.current) return

    const pareado = pareados.find((dispositivo) => dispositivo.id === id)
    if (!pareado) return

    operacaoEmAndamento.current = true
    atualizarOperacao('conectando')
    atualizarMensagem(null)
    try {
      let dispositivo = dispositivosAutorizados.current.get(id)
      if (!dispositivo) {
        const escolhido = await adaptador.requestDevice({ acceptAllDevices: true })
        if (!componenteAtivo.current) return

        registrarDispositivo(escolhido)
        if (escolhido.id !== id) {
          const jaPareado = pareados.some((item) => item.id === escolhido.id)
          atualizarMensagem(jaPareado
            ? 'Você autorizou outro dispositivo da lista. Selecione-o em Dispositivos pareados para conectar.'
            : 'O identificador retornado pelo Chrome mudou. Selecione o aparelho em Dispositivos achados para pareá-lo novamente.')
          return
        }
        dispositivo = escolhido
      }

      const fechar = await abrirConexaoBluetooth(dispositivo, () => {
        fecharConexao.current = null
        atualizarConectado(null)
        atualizarMensagem('A conexão Bluetooth foi perdida. Você pode conectar novamente.')
      })

      if (!componenteAtivo.current) {
        fechar()
        return
      }

      fecharConexao.current = fechar
      atualizarConectado(dadosDoDispositivo(dispositivo))
    } catch (erro) {
      if (!componenteAtivo.current) return

      if (erro instanceof DOMException && (erro.name === 'SecurityError' || erro.name === 'NotAllowedError')) {
        dispositivosAutorizados.current.delete(id)
      }
      const detalhe = erro instanceof Error && erro.message ? ` ${erro.message}` : ''
      atualizarMensagem(`Não foi possível conectar a ${pareado.nome}.${detalhe}`)
    } finally {
      operacaoEmAndamento.current = false
      if (componenteAtivo.current) atualizarOperacao(null)
    }
  }

  function desconectar() {
    fecharConexao.current?.()
    fecharConexao.current = null
    atualizarConectado(null)
    atualizarMensagem(null)
  }

  function removerPareado(id: string) {
    if (operacaoEmAndamento.current) return

    if (conectado?.id === id) desconectar()
    const novaLista = pareados.filter((dispositivo) => dispositivo.id !== id)
    salvarDispositivosPareados(novaLista)
    atualizarPareados(novaLista)
  }

  return {
    encontrados,
    pareados,
    conectado,
    indisponibilidade,
    mensagem,
    operacao,
    procurar,
    parear,
    removerPareado,
    conectar,
    desconectar,
  }
}
