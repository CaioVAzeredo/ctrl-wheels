#include <Arduino.h>
#include <BLE.h>

const char NOME_DISPOSITIVO[] = "CTRL Wheels ESP32";
const BLEUUID UUID_SERVICO("e7c0a5fd-a9ab-491e-8354-22c7210be223");
const BLEUUID UUID_CARACTERISTICA("c6b9bd08-c53b-4533-922d-74dfbc6caeb1");

const BLEUUID UUID_SERVICO_BATERIA((uint16_t)0x180F);
const BLEUUID UUID_NIVEL_BATERIA((uint16_t)0x2A19);

BLECharacteristic caracteristicaBateria;
uint8_t nivelBateria = 75;

void aoConectar(BLEServer&, const BLEConnInfo&) {
  Serial.println("Bluetooth conectado.");
}

void aoDesconectar(BLEServer&, const BLEConnInfo&, uint8_t) {
  Serial.println("Bluetooth desconectado.");
}

void aoReceberBotao(BLECharacteristic& caracteristica, const BLEConnInfo&) {
  Serial.print("Botao: ");
  Serial.println(caracteristica.getStringValue());
}

void setup() {
  Serial.begin(9600);

  if (!BLE.begin(NOME_DISPOSITIVO)) {
    Serial.println("Falha ao iniciar BLE.");
    return;
  }

  BLEServer servidor = BLE.createServer();
  if (!servidor) {
    Serial.println("Falha ao criar o servidor BLE.");
    return;
  }

  servidor.onConnect(aoConectar);
  servidor.onDisconnect(aoDesconectar);
  servidor.advertiseOnDisconnect(true);

  BLEService servico = servidor.createService(UUID_SERVICO);
  if (!servico) {
    Serial.println("Falha ao criar o servico BLE.");
    return;
  }

  BLECharacteristic caracteristica = servico.createCharacteristic(
    UUID_CARACTERISTICA,
    BLEProperty::Write,
    BLEPermission::WriteOpen
  );
  if (!caracteristica) {
    Serial.println("Falha ao criar a caracteristica BLE.");
    return;
  }
  caracteristica.onWrite(aoReceberBotao);

  BLEService servicoBateria = servidor.createService(UUID_SERVICO_BATERIA);
  if (!servicoBateria) {
    Serial.println("Falha ao criar o servico de bateria.");
    return;
  }

  caracteristicaBateria = servicoBateria.createCharacteristic(
    UUID_NIVEL_BATERIA,
    BLEProperty::Read | BLEProperty::Notify,
    BLEPermission::ReadOpen
  );
  if (!caracteristicaBateria) {
    Serial.println("Falha ao criar a caracteristica de bateria.");
    return;
  }
  caracteristicaBateria.setValue(&nivelBateria, sizeof(nivelBateria));

  if (!servidor.start()) {
    Serial.println("Falha ao iniciar o servidor BLE.");
    return;
  }

  BLEAdvertising anuncio = BLE.getAdvertising();
  anuncio.addServiceUUID(UUID_SERVICO);
  anuncio.setName(NOME_DISPOSITIVO);
  anuncio.setScanResponse(true);
  if (!anuncio.start()) {
    Serial.println("Falha ao anunciar o ESP32 por BLE.");
    return;
  }

  Serial.print("Aguardando conexao BLE como ");
  Serial.println(NOME_DISPOSITIVO);
  Serial.println("Bateria de teste inicial: 75%.");
  Serial.println("Digite um numero de 0 a 100 e pressione Enter.");
}

void loop() {
  static int valorDigitado = 0;
  static bool recebeuDigito = false;
  static bool entradaInvalida = false;

  while (Serial.available() > 0) {
    char caractere = Serial.read();

    if (caractere == '\n' || caractere == '\r') {
      if (entradaInvalida) {
        Serial.println("Digite um numero inteiro de 0 a 100.");
      } else if (recebeuDigito && caracteristicaBateria) {
        nivelBateria = static_cast<uint8_t>(valorDigitado);
        caracteristicaBateria.setValue(&nivelBateria, sizeof(nivelBateria));
        caracteristicaBateria.notify();
        Serial.print("Bateria de teste: ");
        Serial.print(nivelBateria);
        Serial.println("%");
      }

      valorDigitado = 0;
      recebeuDigito = false;
      entradaInvalida = false;
    } else if (!entradaInvalida) {
      if (caractere >= '0' && caractere <= '9') {
        recebeuDigito = true;
        valorDigitado = valorDigitado * 10 + (caractere - '0');
        if (valorDigitado > 100) entradaInvalida = true;
      } else {
        entradaInvalida = true;
      }
    }
  }

  delay(10);
}