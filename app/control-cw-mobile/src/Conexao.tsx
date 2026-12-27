import { useRef, useState } from 'react'
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Botao, IconeBluetooth, Logo } from './componentes'
import type { EstadoBluetooth } from './bluetooth/useBluetooth'
import type { DispositivoBluetooth } from './bluetooth/protocolo'
import { cores } from './tema'

function Lista({
  dispositivos, selecionado, mensagem, altura, rem, bloqueada, selecionar, remover,
}: {
  dispositivos: DispositivoBluetooth[]
  selecionado: string | null
  mensagem: string
  altura: number
  rem: number
  bloqueada: boolean
  selecionar: (id: string) => void
  remover?: (id: string) => void
}) {
  const ultimoToque = useRef<{ id: string; horario: number } | null>(null)

  function tocar(id: string) {
    const horario = Date.now()
    const anterior = ultimoToque.current
    if (remover && anterior?.id === id && horario - anterior.horario < 300) {
      ultimoToque.current = null
      remover(id)
      return
    }
    ultimoToque.current = { id, horario }
    if (!bloqueada) selecionar(id)
  }

  return (
    <View style={[estilos.lista, { minHeight: altura, padding: rem / 4, borderRadius: rem }]}>
      {dispositivos.length === 0 && (
        <Text style={[estilos.texto, { color: cores.amareloSubtitulo, fontSize: 0.875 * rem, paddingHorizontal: rem / 2 }]}>{mensagem}</Text>
      )}
      {dispositivos.map((dispositivo, indice) => {
        const primeiro = indice === 0 ? rem : 0
        const ultimo = indice === dispositivos.length - 1 ? rem : 0
        return (
          <Pressable
            key={dispositivo.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: dispositivo.id === selecionado, disabled: bloqueada && !remover }}
            disabled={bloqueada && !remover}
            android_disableSound
            onPress={() => tocar(dispositivo.id)}
            onLongPress={remover && (() => remover(dispositivo.id))}
            delayLongPress={2000}
            style={[
              estilos.item, {
                minHeight: 2.25 * rem, paddingHorizontal: 0.375 * rem, paddingVertical: 0.125 * rem,
                borderTopLeftRadius: primeiro, borderTopRightRadius: primeiro,
                borderBottomLeftRadius: ultimo, borderBottomRightRadius: ultimo,
                backgroundColor: dispositivo.id === selecionado ? cores.verde : 'transparent',
              },
            ]}
          >
            <Text style={[estilos.texto, estilos.negrito, { fontSize: rem, lineHeight: 1.25 * rem }]}>{dispositivo.nome}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}

export default function Conexao({ bluetooth, largura, altura, abrirControle }: {
  bluetooth: EstadoBluetooth; largura: number; altura: number; abrirControle: () => void
}) {
  const [idEncontrado, selecionarEncontrado] = useState<string | null>(null)
  const [idPareado, selecionarPareado] = useState<string | null>(null)
  const [paraRemover, selecionarRemocao] = useState<DispositivoBluetooth | null>(null)
  const rem = largura > 1024 ? 18 : 16
  const emColunas = largura >= 48 * rem
  const cabecalhoLargo = largura >= 40 * rem
  const conectado = bluetooth.conectado
  const ocupado = bluetooth.operacao !== null
  const estaBuscando = bluetooth.operacao === 'buscando'
  const atualEncontrado = bluetooth.encontrados.find((item) => item.id === idEncontrado)
  const atualPareado = conectado ?? bluetooth.pareados.find((item) => item.id === idPareado)
  const mensagem = bluetooth.indisponibilidade ?? bluetooth.mensagem
  const estiloBotao = {
    paddingHorizontal: rem, paddingVertical: rem / 4,
    borderRadius: 999, backgroundColor: cores.azul,
  }
  const letraBotao = (cabecalhoLargo ? 1.25 : 1.125) * rem
  const caixa = { paddingHorizontal: rem, paddingTop: rem, paddingBottom: 0.75 * rem, gap: 0.75 * rem }

  function botao(texto: string, aoTocar: () => void, desabilitado?: boolean, larguraMinima = 0) {
    return (
      <Botao rotulo={texto} estilo={[estiloBotao, { minWidth: larguraMinima }]} desabilitado={desabilitado} aoTocar={aoTocar}
        children={<Text style={[estilos.texto, estilos.negrito, { fontSize: letraBotao, lineHeight: letraBotao * 1.25 }]}>{texto}</Text>}
      />
    )
  }

  function prepararRemocao(id: string) {
    const dispositivo = bluetooth.pareados.find((item) => item.id === id)
    if (dispositivo) selecionarRemocao(dispositivo)
  }

  return (
    <ScrollView style={estilos.tela} contentContainerStyle={{ minHeight: altura, flexGrow: 1 }} bounces={false}>
      <View style={[estilos.cabecalho, { paddingHorizontal: rem, gap: 0.75 * rem }]}>
        {cabecalhoLargo && <View style={estilos.espacoLogo} />}
        <Logo tamanho={(cabecalhoLargo ? 7 : 6) * rem} />
        <View style={estilos.espacoEstado}>
          <View style={[
            estilos.estado, {
              paddingHorizontal: rem, paddingVertical: rem / 4,
              backgroundColor: conectado ? cores.verde : cores.vermelho,
            },
          ]}>
            <Text accessibilityLiveRegion="polite" style={[
              estilos.texto, estilos.negrito, {
                fontSize: (cabecalhoLargo ? 1.25 : 1) * rem, textAlign: 'center',
                color: conectado ? cores.verdeTexto : cores.vermelhoTexto,
                transform: [{ translateY: conectado ? 0 : -2 }],
              },
            ]}>
              {conectado ? <>Conectado ao dispositivo: <Text style={{ color: '#000' }}>{conectado.nome}</Text></> : 'Desconectado'}
            </Text>
          </View>
        </View>
      </View>
      {mensagem && <Text accessibilityLiveRegion="polite" style={[estilos.texto, { color: cores.vermelhoTexto, paddingHorizontal: rem, paddingVertical: rem / 2, fontSize: 0.875 * rem }]}>{mensagem}</Text>}

      <View style={{ flex: 1, flexDirection: emColunas ? 'row' : 'column' }}>
        <View style={[caixa, { flex: emColunas ? 1 : undefined }]}>
          <View style={estilos.acoes}>
            {botao(estaBuscando ? 'Procurando…' : 'Procurar', bluetooth.procurar, !!bluetooth.indisponibilidade || ocupado || !!conectado, cabecalhoLargo ? 9 * rem : 0)}
            {botao('Parear', () => {
              if (!atualEncontrado) return
              bluetooth.parear(atualEncontrado.id)
              selecionarPareado(atualEncontrado.id)
              selecionarEncontrado(null)
            }, !atualEncontrado || !!conectado || bluetooth.operacao === 'conectando')}
          </View>
          <Text style={[estilos.texto, estilos.negrito, { fontSize: rem, lineHeight: 1.3 * rem }]}>Dispositivos achados</Text>
          <Lista dispositivos={bluetooth.encontrados} selecionado={atualEncontrado?.id ?? null}
            mensagem="Nenhum dispositivo encontrado" altura={(emColunas ? 14 : 9) * rem} rem={rem}
            bloqueada={!!conectado || bluetooth.operacao === 'conectando'}
            selecionar={(id) => {
              selecionarEncontrado(id)
              bluetooth.pararBusca()
            }}
          />
        </View>
        <View style={[
          caixa, { flex: 1, borderColor: cores.azul, borderLeftWidth: emColunas ? 2 : 0, borderTopWidth: emColunas ? 0 : 2 },
        ]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rem / 2 }}>
            <Text style={[estilos.texto, estilos.negrito, { fontSize: rem, lineHeight: 1.3 * rem }]}>Dispositivos pareados</Text>
            <IconeBluetooth largura={0.875 * rem} altura={1.25 * rem} cor={cores.amarelo} />
          </View>
          <Lista dispositivos={bluetooth.pareados} selecionado={atualPareado?.id ?? null}
            mensagem="Nenhum dispositivo pareado" altura={(emColunas ? 14 : 9) * rem} rem={rem}
            bloqueada={ocupado || !!conectado} selecionar={selecionarPareado}
            remover={ocupado ? undefined : prepararRemocao}
          />
          <View style={estilos.acoes}>
            {botao(conectado ? 'Desconectar' : bluetooth.operacao === 'conectando' ? 'Conectando…' : 'Conectar', () => {
              if (conectado) bluetooth.desconectar()
              else if (atualPareado) void bluetooth.conectar(atualPareado.id)
            }, ocupado || (!conectado && (!atualPareado || !!bluetooth.indisponibilidade)))}
            {botao('Remover', () => {
              if (atualPareado) prepararRemocao(atualPareado.id)
            }, ocupado || !atualPareado)}
            {botao(conectado ? 'Iniciar' : 'Ver controle', abrirControle)}
          </View>
        </View>
      </View>
      <Modal visible={paraRemover !== null} transparent onRequestClose={() => selecionarRemocao(null)}>
        <View style={estilos.fundoModal}>
          <View style={[estilos.modal, { padding: 1.25 * rem, borderRadius: rem, maxWidth: 24 * rem }]}>
            <Text style={[estilos.texto, estilos.negrito, { fontSize: 1.25 * rem }]}>Remover dispositivo?</Text>
            <Text style={[estilos.texto, { color: '#fff', fontSize: rem, marginTop: 0.75 * rem }]}>
              {paraRemover?.nome} será removido da lista de pareados.{conectado?.id === paraRemover?.id ? ' A conexão Bluetooth também será encerrada.' : ''}
            </Text>
            <View style={[estilos.acoes, { justifyContent: 'flex-end', marginTop: 1.25 * rem }]}>
              <Botao rotulo="Cancelar" estilo={[estiloBotao, { paddingVertical: rem / 2 }]} aoTocar={() => selecionarRemocao(null)}
                children={<Text style={[estilos.texto, estilos.negrito, { fontSize: rem }]}>Cancelar</Text>} />
              <Botao rotulo="Remover" estilo={[estiloBotao, { backgroundColor: cores.vermelho, paddingVertical: rem / 2 }]} aoTocar={() => {
                if (paraRemover) bluetooth.removerPareado(paraRemover.id)
                selecionarRemocao(null)
              }} children={<Text style={[estilos.texto, estilos.negrito, { color: '#fff', fontSize: rem }]}>Remover</Text>} />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  )
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  cabecalho: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 2, borderBottomColor: cores.azul },
  espacoLogo: { flex: 1 },
  espacoEstado: { flex: 1, alignItems: 'flex-end' },
  estado: { borderRadius: 999, maxWidth: '100%' },
  acoes: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  lista: { backgroundColor: cores.azul, flexGrow: 1 },
  item: { justifyContent: 'center' },
  texto: { color: cores.amarelo, includeFontPadding: false },
  negrito: { fontWeight: '700' },
  fundoModal: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#000000A6', padding: 16 },
  modal: { backgroundColor: cores.fundo, width: '100%' },
})
