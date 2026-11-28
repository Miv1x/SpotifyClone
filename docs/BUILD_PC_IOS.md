# Building for PC (Windows / Mac / Linux)

## Option 1 — Run in browser (easiest, no install)
```bash
npm run dev
```
Open http://localhost:5173 — works on any OS.

## Option 2 — Desktop app via Electron
```bash
cd desktop
npm install
npm start          # dev mode (loads vite dev server)
```
For a production build:
```bash
npm run build      # creates .exe / .dmg / .AppImage in desktop/release
```

## Option 3 — Tauri (smaller, faster, recommended for production)
Tauri wraps the web app in a native window using the OS webview.
```bash
npm install -D @tauri-apps/cli
npx tauri init
npm run tauri build
```
Output: a single small installer per OS.

# Building for iOS (Mac required)

iOS builds require a Mac with Xcode.

1. Install Xcode from the App Store.
2. Install CocoaPods: `sudo gem install cocoapods`
3. Add iOS platform:
   ```bash
   npx cap add ios
   npx cap sync ios
   npx cap open ios
   ```
4. In Xcode: select a device/simulator, then Product -> Run.
5. For App Store / TestFlight, archive via Product -> Archive and upload via Xcode Organizer.

## Cloud build (no Mac needed)
Use a CI service like GitHub Actions with a macOS runner, or services like Codemagic / Bitrise, to build iOS without owning a Mac.
