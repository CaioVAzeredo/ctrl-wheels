import { useArrasteCircular } from '../../hooks/useArrasteCircular'

function Analogico({ nome, className = '' }: { nome: string; className?: string }) {
  const { posicao, pressionarPonteiro, acompanharPonteiro, soltarPonteiro } = useArrasteCircular(0.4)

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
