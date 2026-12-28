import Svg, { Polygon } from 'react-native-svg';

type PropriedadesIconeBluetooth = { largura: number; altura: number; cor: string };

export default function IconeBluetooth({ largura, altura, cor }: PropriedadesIconeBluetooth) {
  return (
    <Svg width={largura} height={altura} viewBox="0 0 100 100" preserveAspectRatio="none" accessible={false}>
      <Polygon
        fill={cor}
        points="44,0 98,25 61,50 98,75 44,100 44,61 10,81 0,73 37,50 0,27 10,19 44,39 44,0 57,23 57,39 79,25 57,14 57,23 44,0 44,100 57,86 79,75 57,61 57,86 44,100"
      />
    </Svg>
  );
}
