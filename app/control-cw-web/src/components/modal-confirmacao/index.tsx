import { useEffect, useId, useRef } from 'react'
import Botao from '../botao'

type PropriedadesModalConfirmacao = {
  titulo: string
  mensagem: string
  rotuloConfirmar: string
  confirmar: () => void
  cancelar: () => void
}

function ModalConfirmacao({ titulo, mensagem, rotuloConfirmar, confirmar, cancelar }: PropriedadesModalConfirmacao) {
  const modal = useRef<HTMLDialogElement>(null)
  const tituloId = useId()
  const mensagemId = useId()

  useEffect(() => {
    const elemento = modal.current
    if (!elemento) return

    elemento.showModal()
    return () => elemento.close()
  }, [])

  return (
    <dialog
      className="box-border w-[calc(100%_-_2rem)] max-w-sm rounded-2xl border-0 bg-(--cor-fundo-app) p-5 text-left text-white backdrop:bg-black/65"
      ref={modal}
      aria-labelledby={tituloId}
      aria-describedby={mensagemId}
      onCancel={(evento) => {
        evento.preventDefault()
        cancelar()
      }}
    >
      <h2 id={tituloId} className="m-0! text-xl! font-bold! text-(--cor-amarelo-texto)!">{titulo}</h2>
      <p id={mensagemId} className="mt-3! wrap-anywhere">{mensagem}</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Botao className="rounded-full bg-(--cor-azul-controles) px-4 py-2 font-bold text-(--cor-amarelo-texto)" onClick={cancelar}>
          Cancelar
        </Botao>
        <Botao className="rounded-full bg-(--cor-vermelho-fundo) px-4 py-2 font-bold text-white" onClick={confirmar}>
          {rotuloConfirmar}
        </Botao>
      </div>
    </dialog>
  )
}

export default ModalConfirmacao
