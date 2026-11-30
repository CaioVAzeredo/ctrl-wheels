import Botao from '../../components/botao'
import IconeBluetooth from '../../components/icone-bluetooth'
import Logo from '../../components/logo'
import { useSelecaoUnica } from '../../hooks/useSelecaoUnica'
import type { PropriedadesConexao } from '../../types/paginas'
import './estilo.css'

const estiloBotao = 'rounded-full bg-(--cor-azul-controles) px-4 py-1 text-lg leading-tight font-bold text-inherit sm:text-xl'

function Conexao({ dispositivosEncontrados = [], bluetoothConectado, abrirControle }: PropriedadesConexao) {
  const identificadores = dispositivosEncontrados.map((dispositivo) => dispositivo.id)
  const { selecionado: idDispositivoSelecionado, selecionar: selecionarDispositivo } = useSelecaoUnica(identificadores)
  const podeParear = idDispositivoSelecionado !== null
  const corEstadoBluetooth = bluetoothConectado
    ? 'bg-(--cor-verde-fundo) text-(--cor-verde-texto)'
    : 'bg-(--cor-vermelho-fundo) text-(--cor-vermelho-texto)'

  return (
    <section
      className="conexao flex min-h-svh flex-col bg-(--conexao-fundo) text-left text-(--cor-amarelo-texto)"
      aria-label="Conexão Bluetooth"
    >
      <header className="grid grid-cols-[auto_1fr] items-center gap-3 border-b-2 border-(--cor-azul-controles) px-4 sm:grid-cols-[1fr_auto_1fr]">
        <Logo className="size-24 sm:col-start-2 sm:size-28" />
        <p className={`justify-self-end rounded-full px-4 py-1 text-base leading-tight font-bold sm:text-xl ${corEstadoBluetooth}`} role="status">
          {bluetoothConectado ? 'Conectado' : 'Desconectado'}
        </p>
      </header>

      <div className="grid flex-1 min-[48rem]:grid-cols-2">
        <section className="grid grid-rows-[auto_auto_1fr] gap-3 px-4 pt-4 pb-3" aria-labelledby="dispositivos-achados">
          <div className="flex flex-wrap justify-between gap-2">
            <Botao className={`${estiloBotao} sm:min-w-36`} disabled>Procurar</Botao>
            <Botao className={`${estiloBotao} disabled:opacity-50`} disabled={!podeParear}>
              Parear
            </Botao>
          </div>
          <h2 className="conexao-titulo" id="dispositivos-achados">Dispositivos achados</h2>
          <div className="min-h-36 rounded-2xl bg-(--cor-azul-controles) px-4 py-3 min-[48rem]:min-h-56">
            {dispositivosEncontrados.length === 0 ? (
              <p className="text-sm text-(--cor-amarelo-subtitulo)">Nenhum dispositivo encontrado</p>
            ) : (
              <div className="grid gap-2" role="group" aria-labelledby="dispositivos-achados">
                {dispositivosEncontrados.map((dispositivo) => (
                  <label className="flex cursor-pointer items-center gap-2 py-1 font-bold" key={dispositivo.id}>
                    <input
                      className="accent-(--cor-amarelo-texto)"
                      type="radio"
                      name="dispositivo-encontrado"
                      checked={idDispositivoSelecionado === dispositivo.id}
                      onChange={() => selecionarDispositivo(dispositivo.id)}
                    />
                    {dispositivo.nome}
                  </label>
                ))}
              </div>
            )}
          </div>
        </section>

        <section
          className="grid grid-rows-[auto_1fr_auto] gap-3 border-t-2 border-(--cor-azul-controles) px-4 pt-4 pb-3 min-[48rem]:border-t-0 min-[48rem]:border-l-2"
          aria-labelledby="dispositivos-pareados"
        >
          <h2 className="conexao-titulo flex items-center gap-2" id="dispositivos-pareados">
            Dispositivos pareados
            <IconeBluetooth className="h-5 w-3.5 bg-current" />
          </h2>
          <div className="min-h-36 rounded-2xl bg-(--cor-azul-controles) px-4 py-3 min-[48rem]:min-h-56">
            <p className="text-sm text-(--cor-amarelo-subtitulo)">Nenhum dispositivo pareado</p>
          </div>
          <div className="flex flex-wrap justify-between gap-2">
            <Botao className={estiloBotao} disabled>Conectar</Botao>
            <Botao className={estiloBotao} onClick={abrirControle}>
              {bluetoothConectado ? 'Iniciar' : 'Ver controle'}
            </Botao>
          </div>
        </section>
      </div>
    </section>
  )
}

export default Conexao
