export const cores = {
  fundo: '#070031',
  azul: '#0B43B7',
  vermelho: '#B90404',
  vermelhoTexto: '#FF9A9A',
  vermelhoBateria: '#A72C2C',
  amarelo: '#ECBA1B',
  amareloBateria: '#A7A72C',
  amareloSubtitulo: '#A78005',
  verde: '#047E00',
  verdeTexto: '#6DFB68',
  verdeBateria: '#208C20',
  analogico: '#282828',
}

export function limitar(valor: number, minimo: number, maximo: number) {
  return Math.min(maximo, Math.max(minimo, valor))
}
