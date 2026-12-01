#include <Arduino.h>
#include <BLE.h>

const char NOME_DISPOSITIVO[] = "CTRL Wheels ESP32";
const BLEUUID UUID_SERVICO("e7c0a5fd-a9ab-491e-8354-22c7210be223");
const BLEUUID UUID_CARACTERISTICA("c6b9bd08-c53b-4533-922d-74dfbc6caeb1");
const BLEUUID UUID_SERVICO_BATERIA((uint16_t)0x180F);
const BLEUUID UUID_NIVEL_BATERIA((uint16_t)0x2A19);

BLECharacteristic caracteristicaBateria;
uint8_t nivelBateria = 75;

const int PINO_FAROL = 23;
const int PINO_FAROL_TRASEIRO = 18;
const int PINO_FAROL_DE_MILHA = 22;
const int PINO_LUZ_RE = 17;
const int PINO_SETA_ESQUERDA = 21;
const int PINO_SETA_DIREITA = 19;
const int PINO_SERVO = 25;
const int PINO_MOTOR_IN1 = 26;
const int PINO_MOTOR_IN2 = 27;

const unsigned long INTERVALO_SETA = 500;
const unsigned long INTERVALO_ALERTA_DESCONECTADO = 150;
const unsigned long TEMPO_SEM_COMANDO = 600;

const int BRILHO_FAROL_NORMAL = 154;
const int BRILHO_FAROL_ALTO = 256;
const int BRILHO_LANTERNA = 64;
const int BRILHO_FREIO = 256;

portMUX_TYPE travaControle = portMUX_INITIALIZER_UNLOCKED;
bool controleConectado = false;
bool faroisLigados = false;
bool luzAltaLigada = false;
bool lampejoAtivo = false;
bool freioAtivo = false;

enum class Seta { Desligada, Esquerda, Direita, Alerta, AlertaDesconectado };
Seta setaSelecionada = Seta::Desligada;
int direcaoRecebida = 0;
int aceleracaoRecebida = 0;
unsigned long ultimaDirecao = 0;
unsigned long ultimaAceleracao = 0;

void atualizarMotor(int aceleracao) {
  const int potencia = abs(aceleracao) * 256 / 100;

  if (aceleracao < 0) {
    ledcWrite(PINO_MOTOR_IN1, 0);
    ledcWrite(PINO_MOTOR_IN2, potencia);
  } else {
    ledcWrite(PINO_MOTOR_IN2, 0);
    ledcWrite(PINO_MOTOR_IN1, potencia);
  }
}

void atualizarDirecao(int direcao) {
  const int pulsoEmMicros = 1500 + direcao * 250 / 100;
  ledcWrite(PINO_SERVO, pulsoEmMicros * 16384 / 20000);
}

bool iniciarSaidas() {
  pinMode(PINO_FAROL, OUTPUT);
  pinMode(PINO_FAROL_TRASEIRO, OUTPUT);
  pinMode(PINO_FAROL_DE_MILHA, OUTPUT);
  pinMode(PINO_LUZ_RE, OUTPUT);
  pinMode(PINO_SETA_ESQUERDA, OUTPUT);
  pinMode(PINO_SETA_DIREITA, OUTPUT);
  pinMode(PINO_MOTOR_IN1, OUTPUT);
  pinMode(PINO_MOTOR_IN2, OUTPUT);

  digitalWrite(PINO_FAROL, LOW);
  digitalWrite(PINO_FAROL_TRASEIRO, LOW);
  digitalWrite(PINO_FAROL_DE_MILHA, LOW);
  digitalWrite(PINO_LUZ_RE, LOW);
  digitalWrite(PINO_SETA_ESQUERDA, LOW);
  digitalWrite(PINO_SETA_DIREITA, LOW);
  digitalWrite(PINO_MOTOR_IN1, LOW);
  digitalWrite(PINO_MOTOR_IN2, LOW);

  if (!ledcAttach(PINO_MOTOR_IN1, 1000, 8)) return false;
  if (!ledcAttach(PINO_MOTOR_IN2, 1000, 8)) return false;
  atualizarMotor(0);

  if (!ledcAttach(PINO_FAROL, 1000, 8)) return false;
  ledcWrite(PINO_FAROL, 0);

  if (!ledcAttach(PINO_FAROL_TRASEIRO, 1000, 8)) return false;
  ledcWrite(PINO_FAROL_TRASEIRO, 0);

  if (!ledcAttach(PINO_SERVO, 50, 14)) return false;
  atualizarDirecao(0);

  return true;
}

void atualizarSetas(Seta seta, unsigned long agora) {
  static Seta setaAnterior = Seta::Desligada;
  static unsigned long inicioDaSeta = 0;

  if (seta != setaAnterior) {
    inicioDaSeta = agora;
    setaAnterior = seta;
  }

  const bool alerta = seta == Seta::Alerta || seta == Seta::AlertaDesconectado;
  const unsigned long intervalo = seta == Seta::AlertaDesconectado
    ? INTERVALO_ALERTA_DESCONECTADO
    : INTERVALO_SETA;
  const bool faseAcesa = ((agora - inicioDaSeta) / intervalo) % 2 == 0;

  digitalWrite(PINO_SETA_ESQUERDA, (alerta || seta == Seta::Esquerda) && faseAcesa);
  digitalWrite(PINO_SETA_DIREITA, (alerta || seta == Seta::Direita) && faseAcesa);
}

void atualizarControle() {
  static int direcaoAplicada = 0;
  static int aceleracaoAplicada = 0;
  static int brilhoDianteiroAplicado = 0;
  static int brilhoTraseiroAplicado = 0;
  int direcao = 0;
  int aceleracao = 0;

  portENTER_CRITICAL(&travaControle);

  const unsigned long agora = millis();
  const Seta seta = controleConectado ? setaSelecionada : Seta::AlertaDesconectado;
  const bool freando = controleConectado && freioAtivo;
  const bool farolNormal = faroisLigados;
  const bool farolAlto = controleConectado && (luzAltaLigada || lampejoAtivo);

  if (controleConectado && agora - ultimaDirecao < TEMPO_SEM_COMANDO) {
    direcao = direcaoRecebida;
  }

  if (controleConectado && agora - ultimaAceleracao < TEMPO_SEM_COMANDO) {
    aceleracao = aceleracaoRecebida;
  }

  portEXIT_CRITICAL(&travaControle);

  atualizarSetas(seta, agora);

  if (freando || abs(aceleracao) < 8) aceleracao = 0;

  int brilhoDianteiro = 0;
  if (farolAlto) {
    brilhoDianteiro = BRILHO_FAROL_ALTO;
  } else if (farolNormal) {
    brilhoDianteiro = BRILHO_FAROL_NORMAL;
  }

  if (brilhoDianteiro != brilhoDianteiroAplicado) {
    ledcWrite(PINO_FAROL, brilhoDianteiro);
    brilhoDianteiroAplicado = brilhoDianteiro;
  }

  int brilhoTraseiro = 0;
  if (freando) {
    brilhoTraseiro = BRILHO_FREIO;
  } else if (farolNormal) {
    brilhoTraseiro = BRILHO_LANTERNA;
  }

  if (brilhoTraseiro != brilhoTraseiroAplicado) {
    ledcWrite(PINO_FAROL_TRASEIRO, brilhoTraseiro);
    brilhoTraseiroAplicado = brilhoTraseiro;
  }

  if (direcao != direcaoAplicada) {
    atualizarDirecao(direcao);
    direcaoAplicada = direcao;
  }

  if (aceleracao != aceleracaoAplicada) {
    atualizarMotor(aceleracao);

    if (aceleracao < 0) {
      digitalWrite(PINO_LUZ_RE, HIGH);
    } else if (aceleracao > 0) {
      digitalWrite(PINO_LUZ_RE, LOW);
    }

    aceleracaoAplicada = aceleracao;
  }
}

void aoConectar(BLEServer&, const BLEConnInfo&) {
  portENTER_CRITICAL(&travaControle);
  controleConectado = true;
  freioAtivo = false;
  luzAltaLigada = false;
  lampejoAtivo = false;
  setaSelecionada = Seta::Desligada;
  direcaoRecebida = 0;
  aceleracaoRecebida = 0;
  portEXIT_CRITICAL(&travaControle);

  Serial.println("Bluetooth conectado.");
}

void aoDesconectar(BLEServer&, const BLEConnInfo&, uint8_t) {
  portENTER_CRITICAL(&travaControle);
  controleConectado = false;
  freioAtivo = false;
  luzAltaLigada = false;
  lampejoAtivo = false;
  portEXIT_CRITICAL(&travaControle);

  Serial.println("Bluetooth desconectado.");
}

void aoReceberBotao(BLECharacteristic& caracteristica, const BLEConnInfo&) {
  const String comando = caracteristica.getStringValue();

  if (comando == "X") {
    portENTER_CRITICAL(&travaControle);
    faroisLigados = !faroisLigados;
    portEXIT_CRITICAL(&travaControle);
  } else if (comando == "LUZ_ALTA") {
    portENTER_CRITICAL(&travaControle);
    if (controleConectado) luzAltaLigada = !luzAltaLigada;
    portEXIT_CRITICAL(&travaControle);
  } else if (comando == "LAMPEJO_ON" || comando == "LAMPEJO_OFF") {
    portENTER_CRITICAL(&travaControle);
    lampejoAtivo = controleConectado && comando == "LAMPEJO_ON";
    portEXIT_CRITICAL(&travaControle);
  } else if (comando == "A") {
    digitalWrite(PINO_FAROL_DE_MILHA, !digitalRead(PINO_FAROL_DE_MILHA));
  } else if (comando == "FREIO_ON" || comando == "FREIO_OFF") {
    portENTER_CRITICAL(&travaControle);
    freioAtivo = controleConectado && comando == "FREIO_ON";
    portEXIT_CRITICAL(&travaControle);
  } else if (comando == "ESQUERDA" || comando == "DIREITA" || comando == "CENTRO") {
    Seta setaPedida = Seta::Alerta;

    if (comando == "ESQUERDA") {
      setaPedida = Seta::Esquerda;
    } else if (comando == "DIREITA") {
      setaPedida = Seta::Direita;
    }

    portENTER_CRITICAL(&travaControle);
    if (controleConectado) {
      if (setaSelecionada == setaPedida) {
        setaSelecionada = Seta::Desligada;
      } else {
        setaSelecionada = setaPedida;
      }
    }
    portEXIT_CRITICAL(&travaControle);
  }

  if (!comando.startsWith("ANALOG ")) {
    Serial.print("Botao: ");
    Serial.println(comando);
    return;
  }

  char lado;
  int horizontal;
  int vertical;
  char excesso;

  if (sscanf(comando.c_str(), "ANALOG %c %4d %4d %c",
             &lado, &horizontal, &vertical, &excesso) != 3 ||
      (lado != 'E' && lado != 'D') ||
      abs(horizontal) > 100 || abs(vertical) > 100) {
    return;
  }

  portENTER_CRITICAL(&travaControle);

  const unsigned long agora = millis();
  if (lado == 'E') {
    aceleracaoRecebida = vertical;
    ultimaAceleracao = agora;
  } else {
    direcaoRecebida = horizontal;
    ultimaDirecao = agora;
  }

  portEXIT_CRITICAL(&travaControle);
}

void setup() {
  Serial.begin(9600);

  if (!iniciarSaidas()) {
    Serial.println("Falha ao configurar PWM.");
    return;
  }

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

  atualizarControle();
  delay(10);
}