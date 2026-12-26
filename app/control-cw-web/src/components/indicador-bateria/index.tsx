import type { PropriedadesIndicadorBateria } from '../../types/bateria'
import './estilo.css'

function IndicadorBateria({ nivel, faixa }: PropriedadesIndicadorBateria) {
  let faixaAtual = faixa
  if (faixaAtual === undefined && nivel !== undefined) {
    if (nivel <= 25) {
      faixaAtual = 'baixa'
    } else if (nivel < 75) {
      faixaAtual = 'media'
    } else {
      faixaAtual = 'alta'
    }
  }

  const corTexto = nivel === undefined
    ? 'text-(--cor-vermelho-texto)'
    : 'text-(--cor-preenchimento-bateria)'

  return (
    <div className="indicador-bateria w-full" role="group" aria-label="Bateria" data-faixa={faixaAtual}>
      <div className="relative h-[var(--altura-barra-bateria,1.75rem)] overflow-hidden rounded-full border-4 border-solid border-black bg-black" aria-hidden="true">
        {nivel !== undefined && (
          <div className="absolute inset-y-0 left-0 rounded-l-full bg-(--cor-preenchimento-bateria)" style={{ width: `${nivel}%` }} />
        )}
        <span className="indicador-bateria-marcadores absolute inset-0 block" />
      </div>
      <p className={`mt-1! text-center text-xs font-bold ${corTexto}`}>
        {nivel === undefined ? 'Bateria indisponível' : `${nivel}%`}
      </p>
    </div>
  )
}

export default IndicadorBateria
