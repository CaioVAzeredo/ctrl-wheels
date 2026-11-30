import Analogico from '../../components/analogico'
import Botao from '../../components/botao'
import IconeBluetooth from '../../components/icone-bluetooth'
import IndicadorBateria from '../../components/indicador-bateria'
import Logo from '../../components/logo'
import type { PropriedadesControle } from '../../types/paginas'
import './estilo.css'

const estiloPressionavel = 'touch-manipulation focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--cor-amarelo-texto) active:brightness-50'
const estiloBotao = `${estiloPressionavel} grid size-(--controle-botao) place-items-center p-0`
const estiloLetra = `${estiloBotao} rounded-full bg-(--cor-azul-controles) text-[clamp(1.5rem,5vw,2.6rem)] leading-none font-bold text-(--cor-amarelo-texto)`
const estiloDirecao = `${estiloBotao} bg-transparent`
const estiloSeta = 'controle-seta block size-[88%] bg-(--cor-azul-controles)'

function Controle({ bluetoothConectado, nivelBateria, faixaBateria, abrirConexao }: PropriedadesControle) {
  const corBluetooth = bluetoothConectado ? 'bg-(--cor-verde-fundo)' : 'bg-(--cor-vermelho-fundo)'

  return (
    <section
      className="controle flex min-h-svh items-center justify-center bg-(--controle-fundo) px-4 py-5 select-none sm:px-6"
      aria-label="Controle do veículo"
    >
      <div className="controle-layout grid w-full max-w-5xl items-start">
        <div className="controle-direcional grid grid-cols-3 gap-1 justify-self-center" role="group" aria-label="Direcional">
          <Botao className={`${estiloDirecao} col-start-2`} aria-label="Frente">
            <span className={estiloSeta} aria-hidden="true" />
          </Botao>
          <Botao className={`${estiloDirecao} col-start-1 row-start-2`} aria-label="Esquerda">
            <span className={`${estiloSeta} -rotate-90`} aria-hidden="true" />
          </Botao>
          <Botao className={`${estiloDirecao} col-start-2 row-start-2`} aria-label="Botão central do direcional">
            <span className="size-[65%] rounded-full bg-(--cor-azul-controles)" aria-hidden="true" />
          </Botao>
          <Botao className={`${estiloDirecao} col-start-3 row-start-2`} aria-label="Direita">
            <span className={`${estiloSeta} rotate-90`} aria-hidden="true" />
          </Botao>
          <Botao className={`${estiloDirecao} col-start-2 row-start-3`} aria-label="Ré">
            <span className={`${estiloSeta} rotate-180`} aria-hidden="true" />
          </Botao>
        </div>

        <div className="controle-painel grid w-full max-w-md justify-items-center justify-self-center">
          <Logo className="controle-logo size-20 sm:size-24" />
          <IndicadorBateria nivel={nivelBateria} faixa={faixaBateria} />
        </div>

        <div className="controle-letras grid grid-cols-3 gap-1 justify-self-center" role="group" aria-label="Botões do controle">
          <Botao className={`${estiloLetra} col-start-2`}>A</Botao>
          <Botao className={`${estiloLetra} col-start-1 row-start-2`}>X</Botao>
          <Botao className={`${estiloLetra} col-start-3 row-start-2`}>Y</Botao>
          <Botao className={`${estiloLetra} col-start-2 row-start-3`}>B</Botao>
        </div>

        <Analogico nome="Analógico esquerdo" className="controle-analogico-esquerdo justify-self-center" />
        <Analogico nome="Analógico direito" className="controle-analogico-direito justify-self-center" />

        <div className="controle-rodape flex items-center justify-center gap-3 self-end">
          <Botao
            className={`${estiloPressionavel} rounded-full bg-(--cor-azul-controles) px-3 py-1 text-sm leading-none font-bold text-(--cor-amarelo-texto)`}
            onClick={abrirConexao}
          >
            OPTIONS
          </Botao>
          <IconeBluetooth className={`h-8 w-5 ${corBluetooth}`} />
          <span className="sr-only" role="status">
            {bluetoothConectado ? 'Bluetooth conectado' : 'Bluetooth desconectado'}
          </span>
        </div>
      </div>
    </section>
  )
}

export default Controle
