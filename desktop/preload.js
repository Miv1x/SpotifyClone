// Preload script - exposes safe APIs to the renderer
const { contextBridge } = require('electron')

contextBridge.exposeInMainWorld('spotifyClone', {
  platform: process.platform,
  version: process.versions.electron,
})
