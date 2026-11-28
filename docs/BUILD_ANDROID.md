# Building the Android APK

## Prerequisites (one-time)
1. Install **Android Studio**: https://developer.android.com/studio
   - During install, let it install the Android SDK, platform-tools, and a JDK.
2. After install, open Android Studio once so it finishes setup.
3. Set environment variables (Windows):
   - `ANDROID_HOME` = `C:\Users\<you>\AppData\Local\Android\Sdk`
   - Add to PATH: `%ANDROID_HOME%\platform-tools` and `%ANDROID_HOME%\tools`
4. Verify: open a NEW terminal and run `java -version` and `adb version`.

## Build steps
```bash
cd SpotifyClone
npm run build            # build web assets
npx cap sync android    # copy web assets into android project
cd android
.\gradlew.bat assembleDebug
```

The APK will be at:
`android\app\build\outputs\apk\debug\app-debug.apk`

## Install on your phone
Option A — USB:
1. Enable Developer Options on phone (tap Build Number 7 times in Settings).
2. Enable USB Debugging.
3. Plug in phone, allow the prompt.
4. `adb install android\app\build\outputs\apk\debug\app-debug.apk`

Option B — send the file:
1. Copy the .apk to your phone (email, Drive, cable).
2. On phone, open the file; allow "Install from unknown sources" when prompted.

## Release (signed) APK
```bash
cd android
.\gradlew.bat assembleRelease
```
You'll need to create a keystore first:
```bash
keytool -genkey -v -keystore my-release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias my-alias
```
Then configure signing in `android/app/build.gradle`.

## Notes
- The first build downloads Gradle + SDK components (~1-2 GB). Be patient.
- If `gradlew` fails, open the `android/` folder in Android Studio and use Build -> Build APK(s).
