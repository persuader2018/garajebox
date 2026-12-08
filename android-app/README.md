# GarajeBox Android (Google Play)

Este directorio envuelve la web publicada de **GarajeBox** con **Capacitor** para generar el paquete `.aab` destinado a Google Play Console, siguiendo exactamente la misma estructura que `nutrievolution-app/android-app`.

## Pasos para compilar el AAB

1. Comprueba que `server.url` en `capacitor.config.json` apunta a tu dominio publicado en Vercel.
2. Ejecuta:
   ```bash
   cd android-app
   npm install
   npx cap add android
   npx cap sync android
   ```
3. Abre `android-app/android` en Android Studio (`npx cap open android`), configura tu firma de lanzamiento (`.keystore`) y genera **Build > Generate Signed Bundle / APK > Android App Bundle (.aab)**.
4. En Google Play Console incluye como URL de eliminación de cuenta: `https://<tu-dominio>/legal/baja-cuenta`.
