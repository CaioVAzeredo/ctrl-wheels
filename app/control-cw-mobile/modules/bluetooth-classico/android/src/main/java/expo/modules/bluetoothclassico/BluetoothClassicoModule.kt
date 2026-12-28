package expo.modules.bluetoothclassico

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import androidx.core.content.ContextCompat
import androidx.core.content.IntentCompat
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class BluetoothClassicoModule : Module() {
  private val handler = Handler(Looper.getMainLooper())
  private var cancelarBusca: (() -> Unit)? = null

  override fun definition() = ModuleDefinition {
    Name("CtrlWheelsBluetoothClassico")
    Events("onDeviceFound")

    AsyncFunction("procurar") { promise: Promise ->
      procurar(promise)
    }.runOnQueue(Queues.MAIN)

    OnDestroy {
      handler.post { cancelarBusca?.invoke() }
    }
  }

  @SuppressLint("MissingPermission")
  private fun procurar(promise: Promise) {
    val contexto = appContext.reactContext?.applicationContext
    val adaptador = contexto?.getSystemService(BluetoothManager::class.java)?.adapter
    if (contexto == null || adaptador == null) {
      promise.reject("BLUETOOTH_INDISPONIVEL", "O Bluetooth está indisponível neste aparelho.", null)
      return
    }
    if (cancelarBusca != null) {
      promise.reject("BUSCA_EM_ANDAMENTO", "Já existe uma busca Bluetooth em andamento.", null)
      return
    }

    val encontrados = linkedMapOf<String, Bundle>()
    var receptor: BroadcastReceiver? = null
    var iniciouDescoberta = false
    var encerrada = false
    lateinit var limite: Runnable

    fun encerrar(erro: String? = null) {
      if (encerrada) return
      encerrada = true
      cancelarBusca = null
      handler.removeCallbacks(limite)
      receptor?.let(contexto::unregisterReceiver)
      if (iniciouDescoberta) runCatching { adaptador.cancelDiscovery() }
      if (erro == null) promise.resolve(encontrados.values.toList())
      else promise.reject("BUSCA_BLUETOOTH_CLASSICO", erro, null)
    }

    limite = Runnable { encerrar() }
    cancelarBusca = { encerrar("A busca Bluetooth foi encerrada.") }

    val ouvinte = object : BroadcastReceiver() {
      override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
          BluetoothAdapter.ACTION_DISCOVERY_FINISHED -> encerrar()
          BluetoothDevice.ACTION_FOUND -> {
            val dispositivo = IntentCompat.getParcelableExtra(intent, BluetoothDevice.EXTRA_DEVICE, BluetoothDevice::class.java) ?: return
            try {
              val id = dispositivo.address
              val nome = intent.getStringExtra(BluetoothDevice.EXTRA_NAME) ?: dispositivo.name
              val anterior = encontrados[id]
              val tecnologia = if (dispositivo.type == BluetoothDevice.DEVICE_TYPE_CLASSIC) "classico" else null
              if (anterior != null && anterior.getString("nome") == nome && anterior.getString("tecnologia") == tecnologia) return

              val encontrado = Bundle().apply {
                putString("id", id)
                putString("nome", nome ?: anterior?.getString("nome"))
                putString("tecnologia", tecnologia)
              }
              encontrados[id] = encontrado
              sendEvent("onDeviceFound", encontrado)
            } catch (_: SecurityException) {
              encerrar("Permita o acesso a Dispositivos próximos nas configurações do Android.")
            }
          }
        }
      }
    }

    try {
      val filtro = IntentFilter().apply {
        addAction(BluetoothDevice.ACTION_FOUND)
        addAction(BluetoothAdapter.ACTION_DISCOVERY_FINISHED)
      }
      ContextCompat.registerReceiver(contexto, ouvinte, filtro, ContextCompat.RECEIVER_EXPORTED)
      receptor = ouvinte
      if (!adaptador.isDiscovering) {
        iniciouDescoberta = adaptador.startDiscovery()
        if (!iniciouDescoberta) {
          encerrar("O Android não conseguiu iniciar a busca por Bluetooth Clássico.")
          return
        }
      }
      handler.postDelayed(limite, 25_000)
    } catch (_: SecurityException) {
      encerrar("Permita o acesso a Dispositivos próximos nas configurações do Android.")
    }
  }
}
