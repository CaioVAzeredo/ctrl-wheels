import AsyncStorage from '@react-native-async-storage/async-storage';
import { fromByteArray, toByteArray } from 'base64-js';
import { requireOptionalNativeModule } from 'expo';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { PermissionsAndroid, Platform } from 'react-native';
import { BleManager, ScanMode, State } from 'react-native-ble-plx';
import type { Device, Subscription } from 'react-native-ble-plx';
import type { DispositivoBluetooth, ServicoBluetooth, SessaoBluetooth } from '../types/bluetooth';

const chavePareados = 'ctrl-wheels.bluetooth.pareados';
const uuidServicoControle = 'e7c0a5fd-a9ab-491e-8354-22c7210be223';
const uuidCaracteristicaControle = 'c6b9bd08-c53b-4533-922d-74dfbc6caeb1';
const uuidServicoBateria = '0000180f-0000-1000-8000-00805f9b34fb';
const uuidNivelBateria = '00002a19-0000-1000-8000-00805f9b34fb';
const nomeDesconhecido = 'Dispositivo sem nome';
const tempoBusca = 10000;
const tempoConexao = 10000;

type EncontradoClassico = { id: string; nome: string | null; tecnologia: 'classico' | null };

type ModuloBluetoothClassico = {
  procurar: () => Promise<EncontradoClassico[]>;
  addListener: (evento: 'onDeviceFound', listener: (dispositivo: EncontradoClassico) => void) => { remove: () => void };
};

let gerenciador: BleManager | undefined;
let fechamentoPendente: Promise<void> = Promise.resolve();

async function pedirPermissoes() {
  if (Platform.OS !== 'android') return;

  const permissoes = Number(Platform.Version) >= 31
    ? [PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN, PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT]
    : [PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION];
  const respostas = await PermissionsAndroid.requestMultiple(permissoes);
  if (!permissoes.every((permissao) => respostas[permissao] === PermissionsAndroid.RESULTS.GRANTED)) {
    throw new Error('Permita o acesso ao Bluetooth nas configurações do aparelho.');
  }
}

async function aguardarEstado(instancia: BleManager): Promise<State> {
  const estado = await instancia.state();
  if (estado !== State.Unknown && estado !== State.Resetting) return estado;

  return new Promise((resolver) => {
    let finalizado = false;
    const temporizador = setTimeout(() => finalizar(estado), tempoConexao);

    function finalizar(atual: State) {
      if (finalizado) return;

      finalizado = true;
      clearTimeout(temporizador);
      observador.remove();
      resolver(atual);
    }

    const observador = instancia.onStateChange((atual) => {
      if (atual !== State.Unknown && atual !== State.Resetting) finalizar(atual);
    }, true);
  });
}

async function prepararBluetooth() {
  gerenciador ??= new BleManager();

  const estado = await aguardarEstado(gerenciador);
  if (estado === State.Unauthorized) throw new Error('Permita o acesso ao Bluetooth nas configurações do aparelho.');
  if (estado === State.Unsupported) throw new Error('Este aparelho não oferece Bluetooth Low Energy.');
  if (estado === State.PoweredOff) throw new Error('Ative o Bluetooth para continuar.');
  if (estado !== State.PoweredOn) throw new Error('O Bluetooth ainda não está disponível. Tente novamente.');

  return gerenciador;
}

async function carregarPareados(): Promise<DispositivoBluetooth[]> {
  const valor = await AsyncStorage.getItem(chavePareados);
  const dados: unknown = valor ? JSON.parse(valor) : [];
  if (!Array.isArray(dados)) return [];

  return dados.filter((item): item is DispositivoBluetooth => (
    item !== null && typeof item === 'object' && 'id' in item && 'nome' in item
      && typeof item.id === 'string' && typeof item.nome === 'string'
  ));
}

function salvarPareados(dispositivos: readonly DispositivoBluetooth[]) {
  return AsyncStorage.setItem(chavePareados, JSON.stringify(dispositivos));
}

async function procurarBle(aoEncontrar: (dispositivo: DispositivoBluetooth) => void): Promise<DispositivoBluetooth[]> {
  const instancia = await prepararBluetooth();
  const encontrados = new Map<string, DispositivoBluetooth>();

  return new Promise((resolver, rejeitar) => {
    let encerrada = false;
    const temporizador = setTimeout(() => void encerrar(), tempoBusca);

    async function encerrar(erro?: unknown) {
      if (encerrada) return;

      encerrada = true;
      clearTimeout(temporizador);
      await instancia.stopDeviceScan().catch(() => {});
      if (erro) rejeitar(erro);
      else resolver(Array.from(encontrados.values()));
    }

    const opcoes = Platform.OS === 'android'
      ? { scanMode: ScanMode.LowLatency, legacyScan: Number(Platform.Version) < 26 }
      : null;

    void instancia.startDeviceScan(null, opcoes, (erro, dispositivo) => {
      if (encerrada) return;
      if (erro) {
        void encerrar(erro);
        return;
      }

      if (!dispositivo) return;

      const nome = dispositivo.name || dispositivo.localName;
      const anterior = encontrados.get(dispositivo.id);
      if (!anterior || (anterior.nome === nomeDesconhecido && nome && nome !== anterior.nome)) {
        const encontrado: DispositivoBluetooth = { id: dispositivo.id, nome: nome || nomeDesconhecido, tecnologia: 'ble' };
        encontrados.set(encontrado.id, encontrado);
        aoEncontrar(encontrado);
      }
    }).catch((erro) => encerrar(erro));
  });
}

async function procurar(aoEncontrar: (dispositivo: DispositivoBluetooth) => void): Promise<DispositivoBluetooth[]> {
  await pedirPermissoes();
  if (Platform.OS !== 'android') return procurarBle(aoEncontrar);

  const modulo = requireOptionalNativeModule<ModuloBluetoothClassico>('CtrlWheelsBluetoothClassico');
  if (!modulo) throw new Error('Instale a build atualizada do CTRL Wheels para procurar dispositivos Bluetooth Clássico.');

  const encontrados = new Map<string, DispositivoBluetooth>();
  function registrar(dispositivo: DispositivoBluetooth) {
    const id = dispositivo.id.toUpperCase();
    const anterior = encontrados.get(id);
    const nome = dispositivo.nome !== nomeDesconhecido ? dispositivo.nome : anterior?.nome ?? nomeDesconhecido;
    if (anterior?.nome === nome && anterior.tecnologia === dispositivo.tecnologia) return;

    const atualizado = { ...dispositivo, id, nome };
    encontrados.set(id, atualizado);
    aoEncontrar(atualizado);
  }

  function registrarClassico(dispositivo: EncontradoClassico) {
    registrar({ id: dispositivo.id, nome: dispositivo.nome || nomeDesconhecido, tecnologia: dispositivo.tecnologia ?? undefined });
  }

  let erroBuscaClassica: unknown;
  const observador = modulo.addListener('onDeviceFound', registrarClassico);
  try {
    const resultados = await modulo.procurar();
    resultados.forEach(registrarClassico);
  } catch (erro) {
    erroBuscaClassica = erro;
  } finally {
    observador.remove();
  }

  try {
    await procurarBle(registrar);
  } catch (erro) {
    if (!encontrados.size) throw erro;
  }
  if (erroBuscaClassica && !encontrados.size) throw erroBuscaClassica;
  return Array.from(encontrados.values());
}

function cancelarConexao(instancia: BleManager, id: string) {
  fechamentoPendente = instancia.cancelDeviceConnection(id).then(() => {}, () => {});
  return fechamentoPendente;
}

function criarSessao(instancia: BleManager, dispositivo: Device, aoDesconectar: () => void): SessaoBluetooth {
  let ativa = true;
  let observadorBateria: Subscription | undefined;
  let fila = Promise.resolve();
  const pendentes = new Map<string, { texto: string; envio: Promise<void> }>();

  function encerrar() {
    ativa = false;
    observadorDesconexao.remove();
    observadorBateria?.remove();
    pendentes.clear();
  }

  const observadorDesconexao = instancia.onDeviceDisconnected(dispositivo.id, () => {
    if (!ativa) return;

    encerrar();
    aoDesconectar();
  });

  function acompanharBateria(aoReceber: (nivel: number) => void) {
    function publicar(valor: string | null) {
      if (!ativa || !valor) return;

      const bytes = toByteArray(valor);
      if (bytes.length === 1 && bytes[0] <= 100) aoReceber(bytes[0]);
    }

    fila = fila.then(async () => {
      if (!ativa) return;

      const caracteristicas = await dispositivo.characteristicsForService(uuidServicoBateria);
      const nivel = caracteristicas.find((item) => item.uuid.toLowerCase() === uuidNivelBateria);
      if (!ativa || !nivel) return;

      let notificacoes = 0;
      if (nivel.isNotifiable) {
        observadorBateria = dispositivo.monitorCharacteristicForService(uuidServicoBateria, uuidNivelBateria, (erro, leitura) => {
          if (!erro && leitura) {
            notificacoes += 1;
            publicar(leitura.value);
          }
        });
      }

      const antesDaLeitura = notificacoes;
      if (nivel.isReadable) {
        const leitura = await dispositivo.readCharacteristicForService(uuidServicoBateria, uuidNivelBateria);
        if (notificacoes === antesDaLeitura) publicar(leitura.value);
      }
    }).catch(() => {
      // O firmware pode oferecer o controle sem o serviço de bateria.
    });
  }

  function enviar(texto: string, canal?: string) {
    const anterior = canal === undefined ? undefined : pendentes.get(canal);
    if (anterior) {
      anterior.texto = texto;
      return anterior.envio;
    }

    const comando = { texto, envio: Promise.resolve() };
    comando.envio = fila.then(async () => {
      if (canal !== undefined) pendentes.delete(canal);
      if (!ativa) return;

      const bytes = Uint8Array.from(comando.texto, (caractere) => caractere.charCodeAt(0));
      await dispositivo.writeCharacteristicWithResponseForService(
        uuidServicoControle, uuidCaracteristicaControle, fromByteArray(bytes),
      );
    });
    if (canal !== undefined) pendentes.set(canal, comando);
    fila = comando.envio.catch(() => {});
    return comando.envio;
  }

  function fechar() {
    if (!ativa) return;

    encerrar();
    void cancelarConexao(instancia, dispositivo.id);
  }

  return { acompanharBateria, enviar, fechar };
}

async function conectar(id: string, aoDesconectar: () => void) {
  await pedirPermissoes();
  const instancia = await prepararBluetooth();
  await fechamentoPendente;

  let sessao: SessaoBluetooth | undefined;
  try {
    const dispositivo = await instancia.connectToDevice(id, { timeout: tempoConexao });
    const pronto = await dispositivo.discoverAllServicesAndCharacteristics();
    sessao = criarSessao(instancia, pronto, aoDesconectar);
    if (!await instancia.isDeviceConnected(id)) throw new Error('O dispositivo encerrou a conexão durante a tentativa.');

    return sessao;
  } catch (erro) {
    if (sessao) sessao.fechar();
    else await cancelarConexao(instancia, id);
    throw erro;
  }
}

function motivoIndisponibilidade() {
  if (Platform.OS !== 'android' && Platform.OS !== 'ios') return 'O Bluetooth deste app está disponível no Android e no iOS.';
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    return 'Abra o CTRL Wheels em uma build de desenvolvimento para usar Bluetooth.';
  }
  return null;
}

export const indisponibilidadeBluetooth = motivoIndisponibilidade();
export const servicoBluetooth: ServicoBluetooth | undefined = indisponibilidadeBluetooth
  ? undefined
  : { procurar, conectar, carregarPareados, salvarPareados };
