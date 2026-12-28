import { usePathname, useRouter } from 'expo-router';
import type { Href } from 'expo-router';

export function useNavegacao() {
  const caminhoAtual = usePathname();
  const router = useRouter();

  return {
    caminhoAtual,
    navegarPara: (caminho: Href) => router.navigate(caminho),
    voltarPara: (caminho: Href) => router.dismissTo(caminho),
  };
}
