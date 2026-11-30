import { useEffect, useState } from 'react'

export function useNavegacao() {
  const [caminhoAtual, atualizarCaminho] = useState(() => window.location.pathname)

  useEffect(() => {
    function atualizarPeloHistorico() {
      atualizarCaminho(window.location.pathname)
    }

    window.addEventListener('popstate', atualizarPeloHistorico)
    return () => window.removeEventListener('popstate', atualizarPeloHistorico)
  }, [])

  function navegarPara(caminho: string) {
    window.history.pushState(null, '', caminho)
    atualizarCaminho(window.location.pathname)
  }

  return { caminhoAtual, navegarPara }
}
