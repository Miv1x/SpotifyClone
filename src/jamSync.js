// Jam sync engine — handles real-time playback synchronization
// Supports: BroadcastChannel (local testing), WebRTC (online), WiFi Direct (native/offline)

export class JamSync {
  constructor(role, onMessage) {
    this.role = role // 'leader' | 'admin' | 'member'
    this.onMessage = onMessage
    this.channel = null
    this.peers = new Map()
    this.lastSync = 0
    this.syncInterval = null
  }

  // ---------- BroadcastChannel (same-browser testing) ----------
  initBroadcast(code) {
    if (!('BroadcastChannel' in window)) return false
    this.channel = new BroadcastChannel('jam-' + code)
    this.channel.onmessage = (e) => {
      if (e.data.sender === this.senderId) return // ignore own messages
      this.onMessage(e.data)
    }
    return true
  }

  get senderId() {
    if (!this._senderId) this._senderId = Math.random().toString(36).substring(2, 10)
    return this._senderId
  }

  // ---------- Send sync messages ----------
  broadcast(msg) {
    const payload = { ...msg, sender: this.senderId, timestamp: Date.now() }
    if (this.channel) {
      try { this.channel.postMessage(payload) } catch (e) { console.warn('Broadcast failed', e) }
    }
    // Also send to WebRTC peers
    this.peers.forEach(pc => {
      try { pc.send(JSON.stringify(payload)) } catch (e) { /* peer not ready */ }
    })
  }

  // ---------- Playback sync (leader → clients) ----------
  syncPlay(trackId, position) {
    this.broadcast({ type: 'play', trackId, position, serverTime: Date.now() })
  }
  syncPause(position) {
    this.broadcast({ type: 'pause', position, serverTime: Date.now() })
  }
  syncSeek(position) {
    this.broadcast({ type: 'seek', position, serverTime: Date.now() })
  }
  syncChangeTrack(trackId) {
    this.broadcast({ type: 'changeTrack', trackId, serverTime: Date.now() })
  }
  syncState(state) {
    this.broadcast({ type: 'state', ...state, serverTime: Date.now() })
  }

  // ---------- Heartbeat (drift correction) ----------
  startHeartbeat(getState) {
    if (this.syncInterval) clearInterval(this.syncInterval)
    this.syncInterval = setInterval(() => {
      if (this.role === 'leader' || this.role === 'admin') {
        this.broadcast({ type: 'heartbeat', ...getState(), serverTime: Date.now() })
      }
    }, 1000)
  }
  stopHeartbeat() {
    if (this.syncInterval) { clearInterval(this.syncInterval); this.syncInterval = null }
  }

  // ---------- Drift correction (client side) ----------
  correctDrift(localPosition, serverPosition, serverTime) {
    const now = Date.now()
    const latency = (now - serverTime) / 2
    const expectedPosition = serverPosition + latency / 1000
    const drift = Math.abs(localPosition - expectedPosition)
    // Only correct if drift > 300ms
    if (drift > 0.3) {
      return { shouldSeek: true, targetPosition: expectedPosition }
    }
    return { shouldSeek: false, targetPosition: localPosition }
  }

  // ---------- WebRTC peer management ----------
  addPeer(peerId, dataChannel) {
    this.peers.set(peerId, dataChannel)
    dataChannel.onmessage = (e) => {
      try { this.onMessage(JSON.parse(e.data)) } catch (err) { console.warn('Parse error', err) }
    }
  }
  removePeer(peerId) {
    const dc = this.peers.get(peerId)
    if (dc) { try { dc.close() } catch (e) {} }
    this.peers.delete(peerId)
  }

  // ---------- Cleanup ----------
  destroy() {
    this.stopHeartbeat()
    if (this.channel) { this.channel.close(); this.channel = null }
    this.peers.forEach(dc => { try { dc.close() } catch (e) {} })
    this.peers.clear()
  }
}

// ---------- Message handler helper ----------
export function createMessageHandler(audioRef, tracks, setCurrent, setPlaying, setProgress, flash) {
  return function handleMessage(msg) {
    const audio = audioRef.current
    switch (msg.type) {
      case 'play':
        if (msg.trackId) {
          const t = tracks.find(t => t.id === msg.trackId)
          if (t) setCurrent(t)
        }
        if (audio && msg.position != null) audio.currentTime = msg.position
        audio?.play().catch(() => {})
        setPlaying(true)
        break
      case 'pause':
        audio?.pause()
        if (msg.position != null && audio) audio.currentTime = msg.position
        setPlaying(false)
        break
      case 'seek':
        if (audio && msg.position != null) audio.currentTime = msg.position
        setProgress(msg.position || 0)
        break
      case 'changeTrack':
        const t = tracks.find(t => t.id === msg.trackId)
        if (t) { setCurrent(t); setProgress(0) }
        break
      case 'heartbeat':
        if (audio && !audio.paused) {
          const now = Date.now()
          const latency = (now - msg.serverTime) / 2
          const expected = (msg.position || 0) + latency / 1000
          const drift = Math.abs(audio.currentTime - expected)
          if (drift > 0.5) {
            audio.currentTime = expected
            setProgress(expected)
          }
        }
        break
      case 'state':
        // Full state sync
        if (msg.trackId) {
          const t = tracks.find(t => t.id === msg.trackId)
          if (t) setCurrent(t)
        }
        if (audio && msg.position != null) audio.currentTime = msg.position
        if (msg.playing) { audio?.play().catch(() => {}); setPlaying(true) }
        else { audio?.pause(); setPlaying(false) }
        break
      default:
        break
    }
  }
}
