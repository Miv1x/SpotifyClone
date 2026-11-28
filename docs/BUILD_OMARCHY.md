# Android Studio on Omarchy / Arch Linux (for your friend Miv1x)

Omarchy is Arch-based, so use pacman/AUR.

## Option A — Official repo (recommended)
```bash
sudo pacman -Syu
sudo pacman -S android-studio
```
Then launch: `android-studio` (or from app menu).

## Option B — AUR (latest)
```bash
yay -S android-studio
# or
paru -S android-studio
```

## First launch setup
1. Welcome wizard → Standard install (installs SDK, platform-tools, emulator).
2. Accept licenses:
   ```bash
   yes | sdkmanager --licenses
   ```
   (sdkmanager is at `~/Android/Sdk/cmdline-tools/latest/bin/sdkmanager`)
3. SDK location defaults to `~/Android/Sdk`. Keep it.

## Environment variables
Add to `~/.bashrc` or `~/.zshrc`:
```bash
export ANDROID_HOME="$HOME/Android/Sdk"
export PATH="$PATH:$ANDROID_HOME/platform-tools:$ANDROID_HOME/tools:$ANDROID_HOME/cmdline-tools/latest/bin"
```
Then `source ~/.bashrc`.

Verify:
```bash
java -version
adb version
echo $ANDROID_HOME
```

## Build the APK on Omarchy
```bash
cd SpotifyClone
npm install
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```
APK: `android/app/build/outputs/apk/debug/app-debug.apk`

## If Gradle fails
- Make sure JDK 17 is installed: `sudo pacman -S jdk17-openjdk`, then `sudo archlinux-java set java-17-openjdk`.
- Open the `android/` folder in Android Studio and use Build -> Build APK(s) (GUI fallback).
- First build downloads ~1-2 GB; be patient.

## Install APK on phone (from Omarchy)
```bash
adb install android/app/build/outputs/apk/debug/app-debug.apk
```
Or copy the .apk to the phone and open it.

## Performance tips for faster builds
- Enable Gradle daemon & parallel in `android/gradle.properties`:
  ```
  org.gradle.daemon=true
  org.gradle.parallel=true
  org.gradle.caching=true
  org.gradle.jvmargs=-Xmx4g -XX:MaxMetaspaceSize=512m
  ```
- Use `./gradlew assembleDebug --offline` after first successful build.
