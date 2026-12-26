import { useState } from 'react'
import Botao from '../../components/botao'
import IconeBluetooth from '../../components/icone-bluetooth'
import ListaDispositivos from '../../components/lista-dispositivos'
import Logo from '../../components/logo'
import ModalConfirmacao from '../../components/modal-confirmacao'
import { useSelecaoUnica } from '../../hooks/useSelecaoUnica'
import type { PropriedadesConexao } from '../../types/paginas'
import './estilo.css'

const estiloBotao = 'rounded-full bg-(--cor-azul-controles) px-4 py-1 text-lg leading-tight font-bold text-inherit sm:text-xl'

function Conexao({ bluetooth, abrirControle }: PropriedadesConexao) {
  const [idParaRemover, atualizarIdParaRemover] = useState<string | null>(null)
  const encontrados = useSelecaoUnica(bluetooth.encontrados.map((dispositivo) => dispositivo.id))
  const pareados = useSelecaoUnica(bluetooth.pareados.map((dispositivo) => dispositivo.id))
  const bluetoothConectado = bluetooth.conectado !== null
  const ocupado = bluetooth.operacao !== null
  const idPareadoSelecionado = bluetooth.conectado?.id ?? pareados.selecionado
  const dispositivoParaRemover = bluetooth.pareados.find((dispositivo) => dispositivo.id === idParaRemover)
  const podeProcurar = !bluetooth.indisponibilidade && !ocupado && !bluetoothConectado
  const mensagem = bluetooth.indisponibilidade ?? bluetooth.mensagem
  const corEstadoBluetooth = bluetoothConectado
    ? 'bg-(--cor-verde-fundo) text-(--cor-verde-texto)'
    : 'bg-(--cor-vermelho-fundo) text-(--cor-vermelho-texto)'

  function parearSelecionado() {
    if (encontrados.selecionado === null) return

    bluetooth.parear(encontrados.selecionado)
    pareados.selecionar(encontrados.selecionado)
    encontrados.selecionar(null)
  }

  function conectarOuDesconectar() {
    if (bluetoothConectado) {
      bluetooth.desconectar()
    } else if (pareados.selecionado !== null) {
      void bluetooth.conectar(pareados.selecionado)
    }
  }

  function confirmarRemocao() {
    if (!dispositivoParaRemover || ocupado) return

    bluetooth.removerPareado(dispositivoParaRemover.id)
    atualizarIdParaRemover(null)
  }

  return (
    <section
      className="conexao flex min-h-svh flex-col bg-(--cor-fundo-app) text-left text-(--cor-amarelo-texto)"
      aria-label="Conexão Bluetooth"
    >
      <header className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 border-b-2 border-(--cor-azul-controles) px-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <Logo className="size-24 sm:col-start-2 sm:size-28" />
        <p
          className={`inline-flex box-border min-w-0 max-w-full flex-wrap items-center justify-center justify-self-end gap-x-2 rounded-full px-4 py-1 text-center text-base leading-tight font-bold sm:text-xl ${corEstadoBluetooth}`}
          role="status"
        >
          {bluetooth.conectado ? (
            <>
              <span>Conectado ao dispositivo:</span>
              <span className="min-w-0 wrap-anywhere text-black">{bluetooth.conectado.nome}</span>
            </>
          ) : (
            <span className="relative -top-[2px]">Desconectado</span>
          )}
        </p>
      </header>

      {mensagem && (
        <p className="px-4 py-2 text-sm text-(--cor-vermelho-texto)" role="status">{mensagem}</p>
      )}

      <div className="grid flex-1 min-[48rem]:grid-cols-2">
        <section className="grid grid-rows-[auto_auto_1fr] gap-3 px-4 pt-4 pb-3" aria-labelledby="dispositivos-achados">
          <div className="flex flex-wrap justify-between gap-2">
            <Botao className={`${estiloBotao} sm:min-w-36`} disabled={!podeProcurar} onClick={bluetooth.procurar}>
              {bluetooth.operacao === 'buscando' ? 'Procurando…' : 'Procurar'}
            </Botao>
            <Botao
              className={`${estiloBotao} disabled:opacity-50`}
              disabled={encontrados.selecionado === null || ocupado || bluetoothConectado}
              onClick={parearSelecionado}
            >
              Parear
            </Botao>
          </div>
          <h2 className="conexao-titulo" id="dispositivos-achados">Dispositivos achados</h2>
          <ListaDispositivos
            dispositivos={bluetooth.encontrados}
            tituloId="dispositivos-achados"
            mensagemVazia="Nenhum dispositivo encontrado"
            selecionado={encontrados.selecionado}
            ocultarMarcador
            desabilitada={ocupado || bluetoothConectado}
            selecionar={encontrados.selecionar}
          />
        </section>

        <section
          className="grid grid-rows-[auto_1fr_auto] gap-3 border-t-2 border-(--cor-azul-controles) px-4 pt-4 pb-3 min-[48rem]:border-t-0 min-[48rem]:border-l-2"
          aria-labelledby="dispositivos-pareados"
        >
          <h2 className="conexao-titulo flex items-center gap-2" id="dispositivos-pareados">
            Dispositivos pareados
            <IconeBluetooth className="h-5 w-3.5 bg-current" />
          </h2>
          <ListaDispositivos
            dispositivos={bluetooth.pareados}
            tituloId="dispositivos-pareados"
            mensagemVazia="Nenhum dispositivo pareado"
            selecionado={pareados.selecionado}
            conectado={bluetooth.conectado?.id}
            ocultarMarcador
            desabilitada={ocupado || bluetoothConectado}
            selecionar={pareados.selecionar}
            aoAbrirAcoes={ocupado ? undefined : atualizarIdParaRemover}
          />
          <div className="flex flex-wrap justify-between gap-2">
            <Botao
              className={estiloBotao}
              disabled={ocupado || (!bluetoothConectado && (pareados.selecionado === null || bluetooth.indisponibilidade !== null))}
              onClick={conectarOuDesconectar}
            >
              {bluetoothConectado ? 'Desconectar' : bluetooth.operacao === 'conectando' ? 'Conectando…' : 'Conectar'}
            </Botao>
            <Botao
              className={`${estiloBotao} disabled:opacity-50`}
              disabled={ocupado || idPareadoSelecionado === null}
              aria-haspopup="dialog"
              onClick={() => atualizarIdParaRemover(idPareadoSelecionado)}
            >
              Remover
            </Botao>
            <Botao className={estiloBotao} onClick={abrirControle}>
              {bluetoothConectado ? 'Iniciar' : 'Ver controle'}
            </Botao>
          </div>
        </section>
      </div>
      {dispositivoParaRemover && (
        <ModalConfirmacao
          titulo="Remover dispositivo?"
          mensagem={`${dispositivoParaRemover.nome} será removido da lista de pareados.${bluetooth.conectado?.id === dispositivoParaRemover.id ? ' A conexão Bluetooth também será encerrada.' : ''}`}
          rotuloConfirmar="Remover"
          cancelar={() => atualizarIdParaRemover(null)}
          confirmar={confirmarRemocao}
        />
      )}
    </section>
  )
}

export default Conexao
