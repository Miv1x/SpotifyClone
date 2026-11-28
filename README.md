# SpotifyClone - Free Music App

A Spotify-like music app with all premium features free: offline playback, local jam, no subscription.
Repo owner: Miv1x · Contributor: mftxzy

## Features (planned)
- Free playback of all songs (no subscription)
- Offline player (download songs for offline)
- Local Jam (listen together locally)
- Music import from Spotify (import playlists)
- Android APK + PC + iOS
- In future: Linux and Windows desktop builds

## Getting started

### Clone the repo
```bash
git clone https://github.com/Miv1x/SpotifyClone.git
cd SpotifyClone
```

### Install dependencies
```bash
npm install
```

### Run in browser (dev)
```bash
npm run dev
```

### Build Android APK
```bash
npm run build:android
```

## Docs
- `docs/GIT_WORKFLOW.md` — clone/pull/push/branches
- `docs/BUILD_ANDROID.md` — Windows Android Studio
- `docs/BUILD_OMARCHY.md` — Arch/Omarchy (Linux) for Miv1x
- `docs/BUILD_PC_IOS.md` — PC (Electron) + iOS

## Project structure
- `src/` - React app source
- `android/` - Capacitor Android project
- `desktop/` - Electron desktop (PC) wrapper
- `docs/` - build guides
