import { useBluetooth } from './hooks/useBluetooth'
import { useNavegacao } from './hooks/useNavegacao'
import Conexao from './pages/conexao'
import Controle from './pages/controle'
import './App.css'

function App() {
  const { caminhoAtual, navegarPara } = useNavegacao()
  const bluetooth = useBluetooth()

  return (
    <main>
      {caminhoAtual === '/controle' ? (
        <Controle
          bluetoothConectado={bluetooth.conectado !== null}
          mensagemBluetooth={bluetooth.mensagem}
          enviarComando={bluetooth.enviarComando}
          nivelBateria={bluetooth.nivelBateria}
          abrirConexao={() => navegarPara('/')}
        />
      ) : (
        <Conexao bluetooth={bluetooth} abrirControle={() => navegarPara('/controle')} />
      )}
    </main>
  )
}

export default App
