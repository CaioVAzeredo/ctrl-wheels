export type DispositivoBluetooth = {
  id: string;
  nome: string;
  tecnologia?: 'classico' | 'ble';
};

export type SessaoBluetooth = {
  acompanharBateria: (aoReceber: (nivel: number) => void) => void;
  enviar: (comando: string, canal?: string) => Promise<void>;
  fechar: () => void;
};

export type ServicoBluetooth = {
  procurar: (aoEncontrar: (dispositivo: DispositivoBluetooth) => void) => Promise<readonly DispositivoBluetooth[]>;
  conectar: (id: string, aoDesconectar: () => void) => Promise<SessaoBluetooth>;
  carregarPareados?: () => Promise<readonly DispositivoBluetooth[]>;
  salvarPareados?: (dispositivos: readonly DispositivoBluetooth[]) => Promise<void>;
};

export type EstadoBluetooth = {
  encontrados: readonly DispositivoBluetooth[];
  pareados: readonly DispositivoBluetooth[];
  conectado: DispositivoBluetooth | null;
  nivelBateria?: number;
  indisponibilidade: string | null;
  mensagem: string | null;
  operacao: 'buscando' | 'conectando' | null;
  procurar: () => void | Promise<void>;
  parear: (id: string) => void;
  removerPareado: (id: string) => void;
  conectar: (id: string) => void | Promise<void>;
  desconectar: () => void;
  enviarComando: (comando: string, canal?: string) => Promise<void>;
};
