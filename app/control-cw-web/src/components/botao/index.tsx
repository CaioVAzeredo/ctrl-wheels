import type { ComponentPropsWithoutRef } from 'react'

function Botao({ type = 'button', className = '', children, ...propriedades }: ComponentPropsWithoutRef<'button'>) {
  return (
    <button {...propriedades} type={type} className={`border-0 enabled:cursor-pointer disabled:cursor-not-allowed ${className}`}>
      {children}
    </button>
  )
}

export default Botao
