import { StyleSheet, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useArrasteCircular } from '../../hooks/useArrasteCircular';
import { cores } from '../../paleta';

type PropriedadesAnalogico = {
  nome: string;
  tamanho: number;
  borda: number;
  aoMover?: (horizontal: number, vertical: number) => void;
};

export default function Analogico({ nome, tamanho, borda, aoMover }: PropriedadesAnalogico) {
  const { posicao, gesto } = useArrasteCircular(tamanho, aoMover);

  return (
    <GestureDetector gesture={gesto} touchAction="none">
      <View
        accessible
        accessibilityLabel={nome}
        style={[estilos.base, { width: tamanho, height: tamanho, borderRadius: tamanho / 2 }]}
      >
        <View
          pointerEvents="none"
          style={[
            estilos.manopla,
            {
              top: borda, right: borda, bottom: borda, left: borda,
              borderRadius: tamanho / 2,
              transform: [{ translateX: posicao.horizontal }, { translateY: posicao.vertical }],
            },
          ]}
        />
      </View>
    </GestureDetector>
  );
}

const estilos = StyleSheet.create({
  base: { backgroundColor: cores.azulControles },
  manopla: { position: 'absolute', backgroundColor: '#282828' },
});
