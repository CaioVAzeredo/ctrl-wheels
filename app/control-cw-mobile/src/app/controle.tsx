import { useContext } from 'react';
import { ContextoBluetooth } from '../hooks/useBluetooth';
import Controle from '../pages/controle';

export default function RotaControle() {
  const bluetooth = useContext(ContextoBluetooth);

  return (
    <Controle
      bluetoothConectado={!!bluetooth?.conectado}
      mensagemBluetooth={bluetooth?.mensagem}
      nivelBateria={bluetooth?.nivelBateria}
      enviarComando={bluetooth?.conectado ? bluetooth.enviarComando : undefined}
    />
  );
}
