import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Botao from '../../components/botao';
import IconeBluetooth from '../../components/icone-bluetooth';
import ListaDispositivos from '../../components/lista-dispositivos';
import Logo from '../../components/logo';
import ModalConfirmacao from '../../components/modal-confirmacao';
import { useNavegacao } from '../../hooks/useNavegacao';
import { useSelecaoUnica } from '../../hooks/useSelecaoUnica';
import { cores } from '../../paleta';
import type { PropriedadesConexao } from '../../types/paginas';

export default function Conexao({ bluetooth }: PropriedadesConexao) {
  const { navegarPara } = useNavegacao();
  const { width: largura } = useWindowDimensions();
  const [idParaRemover, atualizarIdParaRemover] = useState<string | null>(null);
  const encontrados = bluetooth?.encontrados ?? [];
  const pareados = bluetooth?.pareados ?? [];
  const selecaoEncontrados = useSelecaoUnica(encontrados.map((dispositivo) => dispositivo.id));
  const selecaoPareados = useSelecaoUnica(pareados.map((dispositivo) => dispositivo.id));
  const conectado = bluetooth?.conectado ?? null;
  const operacao = bluetooth?.operacao ?? null;
  const ocupado = operacao !== null;
  const idPareadoSelecionado = conectado?.id ?? selecaoPareados.selecionado;
  const dispositivoParaRemover = pareados.find((dispositivo) => dispositivo.id === idParaRemover);
  const mensagem = bluetooth?.indisponibilidade ?? bluetooth?.mensagem;
  const podeProcurar = !!bluetooth && !bluetooth.indisponibilidade && !ocupado && !conectado;
  const podeParear = !!bluetooth && selecaoEncontrados.selecionado !== null && !ocupado && !conectado;
  const podeConectar = !!bluetooth && !ocupado && (!!conectado || (idPareadoSelecionado !== null && !bluetooth.indisponibilidade));
  const escala = largura > 1024 ? 18 : 16;
  const cabecalhoLargo = largura >= 640;
  const emColunas = largura >= 768;
  const alturaLista = (emColunas ? 14 : 9) * escala;
  const fonteBotao = (cabecalhoLargo ? 1.25 : 1.125) * escala;
  const margemPainel = {
    paddingHorizontal: escala,
    paddingTop: escala,
    paddingBottom: escala * 0.75,
    gap: escala * 0.75,
  };
  const tituloPainel = { fontSize: escala, lineHeight: 1.3 * escala };

  function parearSelecionado() {
    const id = selecaoEncontrados.selecionado;
    if (!bluetooth || !podeParear || id === null) return;

    bluetooth.parear(id);
    selecaoPareados.selecionar(id);
    selecaoEncontrados.selecionar(null);
  }

  function conectarOuDesconectar() {
    if (!bluetooth || !podeConectar) return;

    if (conectado) bluetooth.desconectar();
    else if (idPareadoSelecionado !== null) void bluetooth.conectar(idPareadoSelecionado);
  }

  function confirmarRemocao() {
    if (!bluetooth || !dispositivoParaRemover || ocupado) return;

    bluetooth.removerPareado(dispositivoParaRemover.id);
    atualizarIdParaRemover(null);
  }

  function botao(rotulo: string, acao: () => void, desabilitado = false, larguraMinima?: number) {
    return (
      <Botao
        disabled={desabilitado}
        onPress={acao}
        style={[estilos.botao, { minWidth: larguraMinima, paddingHorizontal: escala, paddingVertical: escala / 4 }]}
      >
        <Text style={[estilos.textoForte, { fontSize: fonteBotao, lineHeight: 1.25 * fonteBotao }]}>{rotulo}</Text>
      </Botao>
    );
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <StatusBar style="light" />
      <ScrollView style={estilos.area} contentContainerStyle={estilos.conteudo} bounces={false}>
        <View style={[estilos.cabecalho, { paddingHorizontal: escala, gap: escala * 0.75 }]}>
          {cabecalhoLargo && <View style={estilos.espacoCabecalho} />}
          <Logo tamanho={(cabecalhoLargo ? 7 : 6) * escala} />
          <View style={estilos.espacoEstado}>
            <View style={[estilos.estado, {
              backgroundColor: conectado ? cores.verdeFundo : cores.vermelhoFundo,
              paddingHorizontal: escala,
              paddingVertical: escala / 4,
            }]}>
              <Text
                accessibilityLiveRegion="polite"
                style={[estilos.textoForte, estilos.textoEstado, {
                  color: conectado ? cores.verdeTexto : cores.vermelhoTexto,
                  fontSize: (cabecalhoLargo ? 1.25 : 1) * escala,
                  transform: [{ translateY: conectado ? 0 : -2 }],
                }]}
              >
                {conectado ? <>Conectado ao dispositivo: <Text style={estilos.nomeConectado}>{conectado.nome}</Text></> : 'Desconectado'}
              </Text>
            </View>
          </View>
        </View>

        {mensagem && (
          <Text accessibilityLiveRegion="polite" style={[estilos.mensagem, { fontSize: escala * 0.875, paddingHorizontal: escala, paddingVertical: escala / 2 }]}>
            {mensagem}
          </Text>
        )}

        <View style={[estilos.paineis, emColunas && estilos.linha]}>
          <View style={[margemPainel, emColunas && estilos.coluna]}>
            <View style={estilos.acoes}>
              {botao(operacao === 'buscando' ? 'Procurando…' : 'Procurar', () => void bluetooth?.procurar(), !podeProcurar, cabecalhoLargo ? 9 * escala : undefined)}
              {botao('Parear', parearSelecionado, !podeParear)}
            </View>
            <Text accessibilityRole="header" style={[estilos.textoForte, tituloPainel]}>Dispositivos achados</Text>
            <ListaDispositivos
              dispositivos={encontrados}
              mensagemVazia="Nenhum dispositivo encontrado"
              selecionado={selecaoEncontrados.selecionado}
              desabilitada={ocupado || !!conectado}
              selecionar={selecaoEncontrados.selecionar}
              alturaMinima={alturaLista}
              escala={escala}
            />
          </View>

          <View style={[margemPainel, estilos.coluna, estilos.divisoria, emColunas ? estilos.divisoriaEsquerda : estilos.divisoriaTopo]}>
            <View style={[estilos.tituloComIcone, { gap: escala / 2 }]}>
              <Text accessibilityRole="header" style={[estilos.textoForte, tituloPainel]}>Dispositivos pareados</Text>
              <IconeBluetooth largura={0.875 * escala} altura={1.25 * escala} cor={cores.amareloTexto} />
            </View>
            <ListaDispositivos
              dispositivos={pareados}
              mensagemVazia="Nenhum dispositivo pareado"
              selecionado={idPareadoSelecionado}
              desabilitada={ocupado || !!conectado}
              selecionar={selecaoPareados.selecionar}
              aoAbrirAcoes={bluetooth && !ocupado ? atualizarIdParaRemover : undefined}
              alturaMinima={alturaLista}
              escala={escala}
            />
            <View style={estilos.acoes}>
              {botao(conectado ? 'Desconectar' : operacao === 'conectando' ? 'Conectando…' : 'Conectar', conectarOuDesconectar, !podeConectar)}
              {botao('Remover', () => atualizarIdParaRemover(idPareadoSelecionado), ocupado || idPareadoSelecionado === null)}
              {botao(conectado ? 'Iniciar' : 'Ver controle', () => navegarPara('/controle'))}
            </View>
          </View>
        </View>
      </ScrollView>

      {dispositivoParaRemover && (
        <ModalConfirmacao
          titulo="Remover dispositivo?"
          mensagem={`${dispositivoParaRemover.nome} será removido da lista de pareados.${conectado?.id === dispositivoParaRemover.id ? ' A conexão Bluetooth também será encerrada.' : ''}`}
          rotuloConfirmar="Remover"
          confirmar={confirmarRemocao}
          cancelar={() => atualizarIdParaRemover(null)}
        />
      )}
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundoApp },
  area: { flex: 1, width: '100%', maxWidth: 1126, alignSelf: 'center' },
  conteudo: { flexGrow: 1 },
  cabecalho: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 2, borderBottomColor: cores.azulControles },
  espacoCabecalho: { flex: 1 },
  espacoEstado: { flex: 1, alignItems: 'flex-end' },
  estado: { maxWidth: '100%', borderRadius: 999 },
  textoEstado: { textAlign: 'center' },
  nomeConectado: { color: '#000' },
  textoForte: { color: cores.amareloTexto, fontWeight: '700', includeFontPadding: false },
  mensagem: { color: cores.vermelhoTexto, includeFontPadding: false },
  paineis: { flexGrow: 1 },
  linha: { flexDirection: 'row' },
  coluna: { flexGrow: 1, flexBasis: 0, minWidth: 0 },
  divisoria: { borderColor: cores.azulControles },
  divisoriaTopo: { borderTopWidth: 2 },
  divisoriaEsquerda: { borderLeftWidth: 2 },
  tituloComIcone: { flexDirection: 'row', alignItems: 'center' },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  botao: { borderRadius: 999, backgroundColor: cores.azulControles },
});
