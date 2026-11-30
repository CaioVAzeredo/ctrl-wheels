import { useNavegacao } from './hooks/useNavegacao'
import Conexao from './pages/conexao'
import Controle from './pages/controle'
import './App.css'

function App() {
  const { caminhoAtual, navegarPara } = useNavegacao()
  const bluetoothConectado = false

  return (
    <main>
      {caminhoAtual === '/controle' ? (
        <Controle bluetoothConectado={bluetoothConectado} abrirConexao={() => navegarPara('/')} />
      ) : (
        <Conexao bluetoothConectado={bluetoothConectado} abrirControle={() => navegarPara('/controle')} />
      )}
    </main>
  )
}

export default App
