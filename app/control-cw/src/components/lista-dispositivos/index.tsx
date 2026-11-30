import { usePressaoLonga } from '../../hooks/usePressaoLonga'
import type { DispositivoBluetooth } from '../../types/bluetooth'

type PropriedadesListaDispositivos = {
  dispositivos: readonly DispositivoBluetooth[]
  tituloId: string
  mensagemVazia: string
  selecionado: string | null
  conectado?: string
  ocultarMarcador?: boolean
  desabilitada: boolean
  selecionar: (id: string) => void
  aoAbrirAcoes?: (id: string) => void
}

function ListaDispositivos({
  dispositivos, tituloId, mensagemVazia, selecionado, conectado, ocultarMarcador = false, desabilitada, selecionar, aoAbrirAcoes,
}: PropriedadesListaDispositivos) {
  const pressao = usePressaoLonga()
  const espacoPainel = ocultarMarcador ? 'p-1' : 'px-4 py-3'
  const estiloLinha = ocultarMarcador
    ? 'relative box-border min-h-9 w-full px-1.5 py-0.5 text-base leading-tight first:rounded-t-2xl last:rounded-b-2xl has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-(--cor-amarelo-texto)'
    : 'gap-2 rounded-md px-2 py-1'
  const cursorLinha = desabilitada && !aoAbrirAcoes ? '' : 'cursor-pointer'
  const idMarcado = conectado ?? selecionado
  const idDestacado = ocultarMarcador ? idMarcado : conectado

  return (
    <div className={`min-h-36 rounded-2xl bg-(--cor-azul-controles) min-[48rem]:min-h-56 ${espacoPainel}`}>
      {dispositivos.length === 0 ? (
        <p className={`text-sm text-(--cor-amarelo-subtitulo) ${ocultarMarcador ? 'px-2' : ''}`}>{mensagemVazia}</p>
      ) : (
        <div className={ocultarMarcador ? 'grid' : 'grid gap-2'} role="group" aria-labelledby={tituloId}>
          {dispositivos.map((dispositivo) => (
            <label
              className={`flex items-center font-bold ${estiloLinha} ${cursorLinha} ${dispositivo.id === idDestacado ? 'bg-(--cor-verde-fundo)' : ''} ${aoAbrirAcoes ? 'touch-manipulation select-none' : ''}`}
              key={dispositivo.id}
              onDoubleClick={aoAbrirAcoes ? () => aoAbrirAcoes(dispositivo.id) : undefined}
              onPointerDown={aoAbrirAcoes ? (evento) => pressao.iniciarPressao(evento, () => aoAbrirAcoes(dispositivo.id)) : undefined}
              onPointerMove={pressao.acompanharPressao}
              onPointerUp={pressao.terminarPressao}
              onPointerCancel={pressao.terminarPressao}
              onPointerLeave={pressao.terminarPressao}
              onLostPointerCapture={pressao.terminarPressao}
              onClick={pressao.impedirCliqueDepoisDeSegurar}
              onContextMenu={aoAbrirAcoes ? (evento) => evento.preventDefault() : undefined}
            >
              <input
                className={ocultarMarcador ? 'sr-only' : 'accent-(--cor-amarelo-texto)'}
                type="radio"
                name={tituloId}
                checked={dispositivo.id === idMarcado}
                disabled={desabilitada}
                onChange={() => selecionar(dispositivo.id)}
              />
              <span className="min-w-0 wrap-anywhere">{dispositivo.nome}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  )
}

export default ListaDispositivos
