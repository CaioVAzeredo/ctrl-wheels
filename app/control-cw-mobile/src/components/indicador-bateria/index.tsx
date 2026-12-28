import { StyleSheet, Text, View } from 'react-native';
import { cores } from '../../paleta';
import type { PropriedadesIndicadorBateria } from '../../types/bateria';

const coresPorFaixa = {
  baixa: cores.vermelhoBateria,
  media: cores.amareloBateria,
  alta: cores.verdeBateria,
};

export default function IndicadorBateria({ nivel, faixa, altura, escala = 16 }: PropriedadesIndicadorBateria & {
  altura: number;
  escala?: number;
}) {
  let cor = cores.vermelhoTexto;
  if (nivel !== undefined) {
    const faixaAtual = faixa ?? (nivel <= 25 ? 'baixa' : nivel < 75 ? 'media' : 'alta');
    cor = coresPorFaixa[faixaAtual];
  }

  return (
    <View style={estilos.painel}>
      <View style={[estilos.barra, { height: altura, borderWidth: escala / 4 }]}>
        {nivel !== undefined && <View style={[estilos.preenchimento, { width: `${nivel}%`, backgroundColor: cor }]} />}
        {[1, 2, 3, 4, 5, 6, 7, 8].map((marca) => (
          <View key={marca} style={[estilos.marca, { left: `${marca * 12.5}%` }]} />
        ))}
      </View>
      <Text style={[estilos.texto, { color: cor, marginTop: escala / 4, fontSize: escala * 0.75, lineHeight: escala }]}>
        {nivel === undefined ? 'Bateria indisponível' : `${nivel}%`}
      </Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  painel: { width: '100%' },
  barra: { backgroundColor: '#000', borderColor: '#000', borderRadius: 999, overflow: 'hidden', justifyContent: 'center' },
  preenchimento: { position: 'absolute', top: 0, bottom: 0, left: 0, borderTopLeftRadius: 999, borderBottomLeftRadius: 999 },
  marca: { position: 'absolute', marginLeft: -1, width: 1, height: '70%', backgroundColor: '#b5b5b5' },
  texto: { fontWeight: '700', includeFontPadding: false, textAlign: 'center' },
});
