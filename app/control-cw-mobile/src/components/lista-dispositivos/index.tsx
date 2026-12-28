import { Pressable, StyleSheet, Text, View } from 'react-native';
import { usePressaoLonga } from '../../hooks/usePressaoLonga';
import { cores } from '../../paleta';
import type { DispositivoBluetooth } from '../../types/bluetooth';

type PropriedadesListaDispositivos = {
  dispositivos: readonly DispositivoBluetooth[];
  mensagemVazia: string;
  selecionado: string | null;
  desabilitada: boolean;
  selecionar: (id: string) => void;
  aoAbrirAcoes?: (id: string) => void;
  alturaMinima: number;
  escala: number;
};

export default function ListaDispositivos({
  dispositivos, mensagemVazia, selecionado, desabilitada, selecionar, aoAbrirAcoes, alturaMinima, escala,
}: PropriedadesListaDispositivos) {
  const { acoesDePressao } = usePressaoLonga<string>();

  return (
    <View style={[estilos.painel, { minHeight: alturaMinima, padding: escala / 4, borderRadius: escala }]}>
      {dispositivos.length === 0 && (
        <Text style={[estilos.mensagemVazia, { fontSize: escala * 0.875, paddingHorizontal: escala / 2 }]}>
          {mensagemVazia}
        </Text>
      )}
      {dispositivos.map((dispositivo, indice) => {
        const marcado = dispositivo.id === selecionado;
        const bloqueado = desabilitada && !aoAbrirAcoes;
        const raioSuperior = indice === 0 ? escala : 0;
        const raioInferior = indice === dispositivos.length - 1 ? escala : 0;

        return (
          <Pressable
            key={dispositivo.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: marcado, disabled: bloqueado }}
            android_disableSound
            disabled={bloqueado}
            {...acoesDePressao(
              dispositivo.id,
              desabilitada ? undefined : () => selecionar(dispositivo.id),
              aoAbrirAcoes && (() => aoAbrirAcoes(dispositivo.id)),
            )}
            style={[
              estilos.item,
              {
                minHeight: 2.25 * escala,
                paddingHorizontal: 0.375 * escala,
                paddingVertical: 0.125 * escala,
                borderTopLeftRadius: raioSuperior,
                borderTopRightRadius: raioSuperior,
                borderBottomLeftRadius: raioInferior,
                borderBottomRightRadius: raioInferior,
                backgroundColor: marcado ? cores.verdeFundo : 'transparent',
              },
            ]}
          >
            <Text style={[estilos.nome, { fontSize: escala, lineHeight: escala * 1.25 }]}>
              {dispositivo.nome}{dispositivo.tecnologia === 'classico' ? ' (Clássico)' : ''}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  painel: { flexGrow: 1, backgroundColor: cores.azulControles },
  item: { justifyContent: 'center' },
  nome: { color: cores.amareloTexto, includeFontPadding: false, fontWeight: '700' },
  mensagemVazia: { color: cores.amareloSubtitulo, includeFontPadding: false },
});
