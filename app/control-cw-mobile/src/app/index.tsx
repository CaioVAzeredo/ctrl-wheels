import { useContext } from 'react';
import { ContextoBluetooth } from '../hooks/useBluetooth';
import Conexao from '../pages/conexao';

export default function RotaConexao() {
  const bluetooth = useContext(ContextoBluetooth);
  return <Conexao bluetooth={bluetooth} />;
}
