# CTRL Wheels Mobile

Versão em React Native com Expo das telas Conexão e Controle do CTRL Wheels.

## Android

Com Android Studio, Android SDK e um dispositivo Android conectado por USB, execute nesta pasta:

```sh
npm ci
npm run android
```

O comando gera o projeto Android e instala uma build de desenvolvimento. Para continuar trabalhando com a build instalada, execute `npm start`.

## iOS

Em um Mac com Xcode, instale as dependências com `npm ci` e execute `npm run ios`. Use um iPhone para testar o Bluetooth.

O Bluetooth usa código nativo do `react-native-ble-plx` e precisa da build de desenvolvimento. Para testar a comunicação, ligue o ESP32 e selecione **Procurar**, **Parear**, **Conectar** e **Iniciar**.
