import { Image } from 'react-native';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const logo = require('../../assets/logo.png');

export default function Logo({ tamanho }: { tamanho: number }) {
  return (
    <Image
      accessibilityLabel="CTRL Wheels"
      source={logo}
      resizeMode="contain"
      style={{ width: tamanho, height: tamanho }}
    />
  );
}
