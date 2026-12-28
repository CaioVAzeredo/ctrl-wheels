import { createContext, useCallback, useEffect, useRef, useState } from 'react';
import type { DispositivoBluetooth, EstadoBluetooth, ServicoBluetooth, SessaoBluetooth } from '../types/bluetooth';

type DadosBluetooth = Pick<EstadoBluetooth, 'encontrados' | 'pareados' | 'conectado' | 'nivelBateria' | 'mensagem' | 'operacao'>;

type CicloBluetooth = {
  servico: ServicoBluetooth;
  dados: DadosBluetooth;
  sessao: SessaoBluetooth | null;
  carga: Promise<void>;
  persistencia: Promise<void>;
};

const dadosIniciais: DadosBluetooth = {
  encontrados: [],
  pareados: [],
  conectado: null,
  mensagem: null,
  operacao: null,
};

export const ContextoBluetooth = createContext<EstadoBluetooth | undefined>(undefined);

export function useBluetooth(
  servico?: ServicoBluetooth,
  indisponibilidade = 'O Bluetooth ainda não está configurado neste app.',
): EstadoBluetooth {
  const cicloAtual = useRef<CicloBluetooth | null>(null);
  const [estado, atualizarEstado] = useState<{ servico?: ServicoBluetooth; dados: DadosBluetooth }>({ dados: dadosIniciais });

  const publicar = useCallback((ciclo: CicloBluetooth, mudancas: Partial<DadosBluetooth>) => {
    if (cicloAtual.current !== ciclo) return;

    ciclo.dados = { ...ciclo.dados, ...mudancas };
    atualizarEstado({ servico: ciclo.servico, dados: ciclo.dados });
  }, []);

  useEffect(() => {
    if (!servico) return;

    const ciclo: CicloBluetooth = {
      servico,
      dados: dadosIniciais,
      sessao: null,
      carga: Promise.resolve(),
      persistencia: Promise.resolve(),
    };
    cicloAtual.current = ciclo;
    ciclo.carga = Promise.resolve().then(async () => {
      const pareados = await servico.carregarPareados?.();
      publicar(ciclo, { pareados: pareados ?? [] });
    }).catch(() => {
      // A busca continua disponível se os pareados não puderem ser carregados.
      publicar(ciclo, {});
    });

    return () => {
      cicloAtual.current = null;
      const sessao = ciclo.sessao;
      ciclo.sessao = null;
      sessao?.fechar();
    };
  }, [servico, publicar]);

  function obterCiclo() {
    const ciclo = cicloAtual.current;
    return ciclo?.servico === servico ? ciclo : null;
  }

  function salvarPareados(ciclo: CicloBluetooth, pareados: readonly DispositivoBluetooth[]) {
    ciclo.persistencia = ciclo.persistencia.then(async () => {
      await ciclo.servico.salvarPareados?.(pareados);
    }).catch(() => {
      // O pareamento continua disponível durante a sessão.
    });
  }

  async function procurar() {
    const ciclo = obterCiclo();
    if (!ciclo || ciclo.dados.operacao || ciclo.sessao) return;

    publicar(ciclo, { operacao: 'buscando', mensagem: null });
    try {
      await ciclo.carga;
      if (cicloAtual.current !== ciclo) return;

      const encontrados = new Map(ciclo.dados.encontrados.map((dispositivo) => [dispositivo.id, dispositivo]));
      const registrar = (dispositivo: DispositivoBluetooth) => {
        if (ciclo.dados.pareados.some((pareado) => pareado.id === dispositivo.id)) return;
        const anterior = encontrados.get(dispositivo.id);
        if (anterior?.nome === dispositivo.nome && anterior.tecnologia === dispositivo.tecnologia) return;

        encontrados.set(dispositivo.id, dispositivo);
        publicar(ciclo, { encontrados: Array.from(encontrados.values()) });
      };

      const resultados = await ciclo.servico.procurar(registrar);
      resultados.forEach(registrar);
      if (ciclo.dados.encontrados.length === 0 && resultados.length > 0) {
        publicar(ciclo, { mensagem: 'Os dispositivos detectados já estão em Dispositivos pareados.' });
      }
    } catch (erro) {
      publicar(ciclo, { mensagem: erro instanceof Error ? erro.message : 'Não foi possível procurar dispositivos Bluetooth.' });
    } finally {
      publicar(ciclo, { operacao: null });
    }
  }

  function parear(id: string) {
    const ciclo = obterCiclo();
    if (!ciclo || ciclo.dados.operacao || ciclo.sessao) return;

    const dispositivo = ciclo.dados.encontrados.find((encontrado) => encontrado.id === id);
    if (!dispositivo) return;

    const pareados = [...ciclo.dados.pareados, dispositivo];
    salvarPareados(ciclo, pareados);
    publicar(ciclo, {
      pareados,
      encontrados: ciclo.dados.encontrados.filter((encontrado) => encontrado.id !== id),
      mensagem: null,
    });
  }

  async function conectar(id: string) {
    const ciclo = obterCiclo();
    if (!ciclo || ciclo.dados.operacao || ciclo.sessao) return;

    const dispositivo = ciclo.dados.pareados.find((pareado) => pareado.id === id);
    if (!dispositivo) return;
    if (dispositivo.tecnologia === 'classico') {
      publicar(ciclo, { mensagem: 'Este dispositivo usa Bluetooth Clássico. O protocolo de controle do app usa BLE.' });
      return;
    }

    publicar(ciclo, { operacao: 'conectando', mensagem: null });
    let perdeuConexao = false;
    let sessao: SessaoBluetooth | undefined;
    try {
      sessao = await ciclo.servico.conectar(id, () => {
        perdeuConexao = true;
        if (sessao && ciclo.sessao !== sessao) return;

        ciclo.sessao = null;
        publicar(ciclo, {
          conectado: null,
          nivelBateria: undefined,
          mensagem: 'A conexão Bluetooth foi perdida. Você pode conectar novamente.',
        });
      });
      if (cicloAtual.current !== ciclo || perdeuConexao) {
        sessao.fechar();
        return;
      }

      ciclo.sessao = sessao;
      publicar(ciclo, { conectado: dispositivo });
    } catch (erro) {
      if (!perdeuConexao) {
        const detalhe = erro instanceof Error && erro.message ? ` ${erro.message}` : '';
        publicar(ciclo, { mensagem: `Não foi possível conectar a ${dispositivo.nome}.${detalhe}` });
      }
    } finally {
      publicar(ciclo, { operacao: null });
    }

    if (!sessao || ciclo.sessao !== sessao) return;

    try {
      sessao.acompanharBateria((nivel) => {
        if (ciclo.sessao === sessao) publicar(ciclo, { nivelBateria: nivel });
      });
    } catch {
      // O controle continua disponível se a bateria não puder ser lida.
    }
  }

  function desconectar() {
    const ciclo = obterCiclo();
    if (!ciclo || !ciclo.sessao) return;

    const sessao = ciclo.sessao;
    ciclo.sessao = null;
    sessao.fechar();
    publicar(ciclo, { conectado: null, nivelBateria: undefined, mensagem: null });
  }

  function removerPareado(id: string) {
    const ciclo = obterCiclo();
    if (!ciclo || ciclo.dados.operacao) return;

    if (ciclo.dados.conectado?.id === id) desconectar();
    const pareados = ciclo.dados.pareados.filter((dispositivo) => dispositivo.id !== id);
    salvarPareados(ciclo, pareados);
    publicar(ciclo, { pareados });
  }

  async function enviarComando(comando: string, canal?: string) {
    const ciclo = obterCiclo();
    const sessao = ciclo?.sessao;
    if (!ciclo || !sessao) return;

    try {
      await sessao.enviar(comando, canal);
      if (ciclo.sessao === sessao && ciclo.dados.mensagem) publicar(ciclo, { mensagem: null });
    } catch (erro) {
      if (ciclo.sessao !== sessao) return;

      const detalhe = erro instanceof Error && erro.message ? ` ${erro.message}` : '';
      publicar(ciclo, { mensagem: `Não foi possível enviar o comando ${comando}.${detalhe}` });
    }
  }

  return {
    ...(estado.servico === servico ? estado.dados : dadosIniciais),
    indisponibilidade: servico ? null : indisponibilidade,
    procurar, parear, conectar, desconectar, removerPareado, enviarComando,
  };
}
