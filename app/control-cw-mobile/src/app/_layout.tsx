import { Stack } from 'expo-router';
import { ContextoBluetooth, useBluetooth } from '../hooks/useBluetooth';
import { indisponibilidadeBluetooth, servicoBluetooth } from '../servicos/bluetooth';

export default function Layout() {
  const bluetooth = useBluetooth(servicoBluetooth, indisponibilidadeBluetooth ?? undefined);

  return (
    <ContextoBluetooth.Provider value={bluetooth}>
      <Stack screenOptions={{ headerShown: false, orientation: 'landscape' }}>
        <Stack.Screen name="index" options={{ title: 'Conexão' }} />
        <Stack.Screen name="controle" options={{ title: 'Controle' }} />
      </Stack>
    </ContextoBluetooth.Provider>
  );
}
