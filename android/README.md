# Android APK — AI Temple Explorer (Capacitor 8)

The shared React + TypeScript + Vite web app lives in `frontend/`, and the native Android project lives in `frontend/android/`.

- **Application ID:** `com.aitempleexplorer.app`
- **App Name:** `AI Temple Explorer`
- **Web Directory:** `dist`
- **SDK:** `minSdkVersion 24`, `compileSdkVersion 36`, `targetSdkVersion 36`
- **Minimal Permissions:** `INTERNET`, `ACCESS_COARSE_LOCATION`, `ACCESS_FINE_LOCATION` (foreground only — no background location, camera, contacts, microphone, or storage permissions).
- **Security:** `allowBackup="false"`, `loggingBehavior: "none"`, `usesCleartextTraffic="false"`. Release builds allow **HTTPS only** (`src/main/res/xml/network_security_config.xml`). Debug builds allow HTTP strictly to `10.0.2.2`, `localhost`, `127.0.0.1`, and the configured dev PC LAN IP (`src/debug/res/xml/network_security_config.xml`). Zero backend or Gemini API keys are packaged in the APK.

## Build Debug APK (Windows PowerShell)

```powershell
# 1. Build web bundle & sync native project
Set-Location "c:\Users\ADMIN\Pictures\temple explore\frontend"
npm run build
npx cap sync android

# 2. Build Debug APK (use user-local Temurin JDK 21 — Gradle 8.14.3 does not support JDK 25)
$env:JAVA_HOME = "$env:USERPROFILE\.jdks\jdk-21.0.13.1+2"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
Set-Location "c:\Users\ADMIN\Pictures\temple explore\frontend\android"
.\gradlew.bat assembleDebug --no-daemon
```

Debug APK output: `frontend\android\app\build\outputs\apk\debug\app-debug.apk`

Install onto a connected USB-debugging phone:

```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r "c:\Users\ADMIN\Pictures\temple explore\frontend\android\app\build\outputs\apk\debug\app-debug.apk"
```

## Development Backend Connectivity (Same Wi-Fi)

`localhost` inside Android points to the phone itself, NOT your PC:
1. Run FastAPI bound to all LAN interfaces on your PC:
   ```powershell
   Set-Location "c:\Users\ADMIN\Pictures\temple explore\backend"
   python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
   ```
2. On the phone, open **Profile → Backend Server Connection** and enter your PC's Wi-Fi IPv4 (e.g. `http://172.24.25.27:8000/api/v1`), **or** build with `VITE_ANDROID_API_BASE_URL` + `VITE_ALLOW_DEV_HTTP=true`.
3. Update `frontend/android/app/src/debug/res/xml/network_security_config.xml` if your PC IP changes.

## Release APK & Play Store AAB (After Device Testing)

1. Point `frontend/.env.production.local` to your deployed **HTTPS** FastAPI URL:
   ```
   VITE_ANDROID_API_BASE_URL=https://api.your-domain.com/api/v1
   ```
2. Generate an upload keystore **outside** the repository:
   ```powershell
   keytool -genkey -v -keystore C:\keys\ai-temple-explorer-release.jks -alias temple-key -keyalg RSA -keysize 2048 -validity 10000
   ```
3. Configure `signingConfigs.release` in `frontend/android/app/build.gradle` reading passwords from environment variables (never commit keystore or passwords).
4. Build:
   ```powershell
   Set-Location "c:\Users\ADMIN\Pictures\temple explore\frontend"
   npm run build; npx cap sync android
   Set-Location "android"
   .\gradlew.bat assembleRelease   # APK: app/build/outputs/apk/release/app-release.apk
   .\gradlew.bat bundleRelease     # AAB: app/build/outputs/bundle/release/app-release.aab
   ```

Do **not** treat an unsigned release build as production-ready.
