import { Pressable, StyleSheet } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

type PropriedadesBotao = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
};

export default function Botao({ style, disabled, ...propriedades }: PropriedadesBotao) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      android_disableSound
      disabled={disabled}
      {...propriedades}
      style={({ pressed }) => [estilos.botao, style, (disabled || pressed) && estilos.opaco]}
    />
  );
}

const estilos = StyleSheet.create({
  botao: { alignItems: 'center', justifyContent: 'center' },
  opaco: { opacity: 0.5 },
});
