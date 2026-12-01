import Analogico from '../../components/analogico'
import Botao from '../../components/botao'
import IconeBluetooth from '../../components/icone-bluetooth'
import IndicadorBateria from '../../components/indicador-bateria'
import Logo from '../../components/logo'
import { useBotaoPressionado } from '../../hooks/useBotaoPressionado'
import type { PropriedadesControle } from '../../types/paginas'
import './estilo.css'

const estiloPressionavel = 'touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--cor-amarelo-texto) active:brightness-50'
const estiloBotao = `${estiloPressionavel} grid size-(--controle-botao) place-items-center p-0`
const estiloLetra = `${estiloBotao} rounded-full bg-(--cor-azul-controles) text-[clamp(1.5rem,5vw,2.6rem)] leading-none font-bold text-(--cor-amarelo-texto)`
const estiloDirecao = `${estiloBotao} bg-transparent`
const estiloSeta = 'controle-seta block size-[88%] bg-(--cor-azul-controles)'

function Controle({ bluetoothConectado, mensagemBluetooth, enviarComando, nivelBateria, faixaBateria, abrirConexao }: PropriedadesControle) {
  const corBluetooth = bluetoothConectado ? 'bg-(--cor-verde-fundo)' : 'bg-(--cor-vermelho-fundo)'
  const freio = useBotaoPressionado(
    () => enviarComando('FREIO_ON'),
    () => enviarComando('FREIO_OFF'),
    () => {
      void enviarComando('ANALOG E 0 0', 'E')
      void enviarComando('FREIO_OFF')
    },
  )
  const lampejo = useBotaoPressionado(
    () => enviarComando('LAMPEJO_ON'),
    () => enviarComando('LAMPEJO_OFF'),
  )

  function abrirOpcoes() {
    void enviarComando('OPTIONS')
    abrirConexao()
  }

  function enviarPosicaoAnalogico(lado: 'E' | 'D', horizontal: number, vertical: number) {
    void enviarComando(`ANALOG ${lado} ${horizontal} ${vertical}`, lado)
  }

  return (
    <section
      className="controle flex min-h-svh flex-col items-center justify-center bg-(--controle-fundo) px-4 py-5 select-none sm:px-6"
      aria-label="Controle do veículo"
    >
      <div className="controle-layout grid w-full max-w-5xl items-start">
        <div className="controle-direcional grid grid-cols-3 gap-1 justify-self-center" role="group" aria-label="Direcional">
          <Botao className={`${estiloDirecao} col-start-2`} aria-label="Luz alta" onClick={() => enviarComando('LUZ_ALTA')}>
            <span className={estiloSeta} aria-hidden="true" />
          </Botao>
          <Botao className={`${estiloDirecao} col-start-1 row-start-2`} aria-label="Esquerda" onClick={() => enviarComando('ESQUERDA')}>
            <span className={`${estiloSeta} -rotate-90`} aria-hidden="true" />
          </Botao>
          <Botao className={`${estiloDirecao} col-start-2 row-start-2`} aria-label="Botão central do direcional" onClick={() => enviarComando('CENTRO')}>
            <span className="size-[65%] rounded-full bg-(--cor-azul-controles)" aria-hidden="true" />
          </Botao>
          <Botao className={`${estiloDirecao} col-start-3 row-start-2`} aria-label="Direita" onClick={() => enviarComando('DIREITA')}>
            <span className={`${estiloSeta} rotate-90`} aria-hidden="true" />
          </Botao>
          <Botao
            className={`${estiloDirecao} col-start-2 row-start-3 touch-none!`}
            aria-label="Lampejo de luz alta"
            {...lampejo}
          >
            <span className={`${estiloSeta} rotate-180`} aria-hidden="true" />
          </Botao>
        </div>

        <div className="controle-painel grid w-full max-w-md justify-items-center justify-self-center">
          <Logo className="controle-logo size-20 sm:size-24" />
          <IndicadorBateria nivel={nivelBateria} faixa={faixaBateria} />
        </div>

        <div className="controle-letras grid grid-cols-3 gap-1 justify-self-center" role="group" aria-label="Botões do controle">
          <Botao className={`${estiloLetra} col-start-2`} onClick={() => enviarComando('A')}>A</Botao>
          <Botao className={`${estiloLetra} col-start-1 row-start-2`} onClick={() => enviarComando('X')}>X</Botao>
          <Botao className={`${estiloLetra} col-start-3 row-start-2`} onClick={() => enviarComando('Y')}>Y</Botao>
          <Botao
            className={`${estiloLetra} col-start-2 row-start-3 touch-none!`}
            aria-label="Freio (B)"
            {...freio}
          >
            B
          </Botao>
        </div>

        <Analogico
          nome="Analógico esquerdo"
          className="controle-analogico-esquerdo justify-self-center"
          aoMover={(horizontal, vertical) => enviarPosicaoAnalogico('E', horizontal, vertical)}
        />
        <Analogico
          nome="Analógico direito"
          className="controle-analogico-direito justify-self-center"
          aoMover={(horizontal, vertical) => enviarPosicaoAnalogico('D', horizontal, vertical)}
        />

        <div className="controle-rodape flex items-center justify-center gap-3 self-end">
          <Botao
            className={`${estiloPressionavel} rounded-full bg-(--cor-azul-controles) px-3 py-1 text-sm leading-none font-bold text-(--cor-amarelo-texto)`}
            onClick={abrirOpcoes}
          >
            OPTIONS
          </Botao>
          <IconeBluetooth className={`h-8 w-5 ${corBluetooth}`} />
          <span className="sr-only" role="status">
            {bluetoothConectado ? 'Bluetooth conectado' : 'Bluetooth desconectado'}
          </span>
        </div>
      </div>
      {mensagemBluetooth && (
        <p className="max-w-md px-2 pt-2 text-center text-sm text-(--cor-vermelho-texto)" role="status">
          {mensagemBluetooth}
        </p>
      )}
    </section>
  )
}

export default Controle
