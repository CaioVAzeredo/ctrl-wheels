import type { FaixaBateria } from './bateria';
import type { EstadoBluetooth } from './bluetooth';

export type PropriedadesConexao = {
  bluetooth?: EstadoBluetooth;
};

export type PropriedadesControle = {
  bluetoothConectado?: boolean;
  mensagemBluetooth?: string | null;
  nivelBateria?: number;
  faixaBateria?: FaixaBateria;
  enviarComando?: EstadoBluetooth['enviarComando'];
};
