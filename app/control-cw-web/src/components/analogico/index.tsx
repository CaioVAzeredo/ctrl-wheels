import { useArrasteCircular } from '../../hooks/useArrasteCircular'

type PropriedadesAnalogico = {
  nome: string
  className?: string
  aoMover?: (horizontal: number, vertical: number) => void
}

function Analogico({ nome, className = '', aoMover }: PropriedadesAnalogico) {
  const { posicao, pressionarPonteiro, acompanharPonteiro, soltarPonteiro } = useArrasteCircular(0.4, aoMover)

  return (
    <div
      className={`relative size-[var(--tamanho-analogico,5rem)] cursor-grab touch-none rounded-full bg-(--cor-azul-controles) active:cursor-grabbing ${className}`}
      role="img"
      aria-label={nome}
      onPointerDown={pressionarPonteiro}
      onPointerMove={acompanharPonteiro}
      onPointerUp={soltarPonteiro}
      onPointerCancel={soltarPonteiro}
      onLostPointerCapture={soltarPonteiro}
    >
      <span
        className="pointer-events-none absolute inset-1 rounded-full bg-[#282828]"
        style={{ transform: `translate(${posicao.horizontal}px, ${posicao.vertical}px)` }}
      />
    </div>
  )
}

export default Analogico
