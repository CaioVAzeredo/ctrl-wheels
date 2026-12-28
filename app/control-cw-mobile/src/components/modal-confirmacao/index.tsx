import { Modal, StyleSheet, Text, View } from 'react-native';
import { cores } from '../../paleta';
import Botao from '../botao';

type PropriedadesModalConfirmacao = {
  titulo: string;
  mensagem: string;
  rotuloConfirmar: string;
  confirmar: () => void;
  cancelar: () => void;
};

export default function ModalConfirmacao({ titulo, mensagem, rotuloConfirmar, confirmar, cancelar }: PropriedadesModalConfirmacao) {
  return (
    <Modal transparent supportedOrientations={['landscape']} onRequestClose={cancelar}>
      <View style={estilos.fundo}>
        <View accessibilityViewIsModal style={estilos.modal}>
          <Text accessibilityRole="header" style={estilos.titulo}>{titulo}</Text>
          <Text style={estilos.mensagem}>{mensagem}</Text>
          <View style={estilos.acoes}>
            <Botao style={[estilos.botao, estilos.botaoCancelar]} onPress={cancelar}>
              <Text style={estilos.textoCancelar}>Cancelar</Text>
            </Botao>
            <Botao style={[estilos.botao, estilos.botaoConfirmar]} onPress={confirmar}>
              <Text style={estilos.textoConfirmar}>{rotuloConfirmar}</Text>
            </Botao>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fundo: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16, backgroundColor: '#000000A6' },
  modal: { width: '100%', maxWidth: 384, borderRadius: 16, backgroundColor: cores.fundoApp, padding: 20 },
  titulo: { color: cores.amareloTexto, fontSize: 20, fontWeight: '700' },
  mensagem: { color: '#FFF', fontSize: 16, marginTop: 12 },
  acoes: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 20 },
  botao: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999 },
  botaoCancelar: { backgroundColor: cores.azulControles },
  botaoConfirmar: { backgroundColor: cores.vermelhoFundo },
  textoCancelar: { color: cores.amareloTexto, fontWeight: '700' },
  textoConfirmar: { color: '#FFF', fontWeight: '700' },
});
