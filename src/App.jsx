import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react'
import { Home, Search, Library, Settings, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Volume2, VolumeX, Heart, Download, Music, FolderOpen, Scan, Moon, Sun, Sliders, Clock, Info, Trash2, Plus, ChevronRight, X, Upload, ListMusic, Sparkles, Palette, Type, Zap, Wifi, Cloud, HardDrive, Headphones, Bell, User, Camera, QrCode, Users, Crown, Shield, LogOut, Copy, Check, Radio, Signal, Bluetooth, Share2, AlertTriangle } from 'lucide-react'
import { THEMES, ACCENTS, FONTS, FONT_SIZES } from './themes.js'
import { JamSync } from './jamSync.js'
import { APP_VERSION, checkForUpdate, downloadAndInstall, clearUpdateCache } from './updateService.js'
import { idbSet, idbGet, idbRemove, safeSetItem, safeGetItem } from './storage.js'

// ---------- Error Boundary ----------
class ErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null } }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error, info) { console.error('App error:', error, info) }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, color: '#ff5c7a', background: '#1a1a2e', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
          <AlertTriangle size={48} />
          <h2 style={{ marginTop: 16 }}>Something went wrong</h2>
          <pre style={{ marginTop: 12, fontSize: 12, color: '#a8a8c0', maxWidth: '90%', overflow: 'auto', whiteSpace: 'pre-wrap' }}>
            {String(this.state.error?.message || this.state.error)}
          </pre>
          <button onClick={() => { localStorage.clear(); window.location.reload() }}
            style={{ marginTop: 20, background: '#7c5cff', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer' }}>
            Reset & Reload
          </button>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------- Like Button ----------
const LikeButton = memo(function LikeButton({ liked, onClick }) {
  return (
    <button className={`icon-btn like ${liked ? 'liked' : ''}`} onClick={onClick} aria-label="like">
      <Heart size={18} fill={liked ? 'currentColor' : 'none'} />
      {liked && <span className="burst" />}
    </button>
  )
})

// ---------- Track Row ----------
const TrackRow = memo(function TrackRow({ t, idx, active, onPlay, onLike, liked }) {
  return (
    <div className={`track-row ${active ? 'active' : ''}`} onClick={onPlay}>
      <div className="idx">{active ? <span className="playing-bars"><i/><i/><i/></span> : idx + 1}</div>
      <div className="meta">
        <div className="title">{t.title}</div>
        <div className="artist">{t.artist} · {t.album}</div>
      </div>
      <div className="dur">{fmt(t.duration)}</div>
      <LikeButton liked={liked} onClick={(e) => { e.stopPropagation(); onLike(t.id) }} />
    </div>
  )
})

// ---------- Profile Avatar ----------
const Avatar = memo(function Avatar({ profile, size = 40, onClick }) {
  const initial = (profile?.name || 'U').charAt(0).toUpperCase()
  return (
    <div className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }} onClick={onClick}>
      {profile?.photo ? <img src={profile.photo} alt="avatar" /> : <span>{initial}</span>}
    </div>
  )
})

const FALLBACK_TRACKS = []

const GENRES = ['All', 'Pop', 'Hip-Hop', 'Rock', 'Electronic', 'Jazz', 'Classical', 'R&B', 'Latin']

const fmt = (s) => {
  if (!s || isNaN(s)) return '0:00'
  const m = Math.floor(s / 60); const sec = Math.floor(s % 60)
  return `${m}:${String(sec).padStart(2, '0')}`
}

function AppContent() {
  // ---------- Core state ----------
  const [view, setView] = useState('home')
  const [query, setQuery] = useState('')
  const [tracks, setTracks] = useState(() => {
    try { return JSON.parse(safeGetItem('tracks', '[]')) } catch { return [] }
  })
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState('')
  const [current, setCurrent] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [liked, setLiked] = useState(() => {
    try { return new Set(JSON.parse(safeGetItem('liked', '[]'))) } catch { return new Set() }
  })
  const [status, setStatus] = useState(null)

  // ---------- Theme / customization ----------
  const [themeKey, setThemeKey] = useState(() => localStorage.getItem('theme') || 'dark')
  const [accentKey, setAccentKey] = useState(() => localStorage.getItem('accent') || 'violet')
  const [customAccent, setCustomAccent] = useState(() => localStorage.getItem('customAccent') || '')
  const [fontKey, setFontKey] = useState(() => localStorage.getItem('font') || 'inter')
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('fontSize') || 'medium')
  const [navStyle, setNavStyle] = useState(() => localStorage.getItem('navStyle') || 'default')
  const [navSize, setNavSize] = useState(() => localStorage.getItem('navSize') || 'medium')
  const [glassEffect, setGlassEffect] = useState(() => localStorage.getItem('glass') !== 'false')
  const [playerMinimized, setPlayerMinimized] = useState(false)

  // ---------- Profile ----------
  const [profile, setProfile] = useState(() => {
    try { return JSON.parse(safeGetItem('profile', '{"name":"You","photo":null,"bio":""}')) } catch { return { name: 'You', photo: null, bio: '' } }
  })
  const [editingProfile, setEditingProfile] = useState(false)
  const profileFileRef = useRef(null)

  // ---------- Features ----------
  const [sleepTimer, setSleepTimer] = useState(0)
  const [showEq, setShowEq] = useState(false)
  const [expandedSections, setExpandedSections] = useState(() => new Set(['profile', 'music']))
  const [eq, setEq] = useState({ bass: 50, mid: 50, treble: 50 })
  const [offlineSongs, setOfflineSongs] = useState(() => {
    try { return JSON.parse(localStorage.getItem('offline') || '[]') } catch { return [] }
  })
  const [downloading, setDownloading] = useState(null)
  const [bgPlayback, setBgPlayback] = useState(true)
  const [downloadQuality, setDownloadQuality] = useState('high')

  // ---------- Jam state ----------
  const [jamMode, setJamMode] = useState(null)
  const [jamType, setJamType] = useState('offline')
  const [jamCode, setJamCode] = useState('')
  const [jamInput, setJamInput] = useState('')
  const [jamParticipants, setJamParticipants] = useState([])
  const [jamRole, setJamRole] = useState('member')
  const [jamConnected, setJamConnected] = useState(false)
  const [copied, setCopied] = useState(false)

  // ---------- Update state ----------
  const [updateInfo, setUpdateInfo] = useState(null)
  const [checkingUpdate, setCheckingUpdate] = useState(false)
  const [downloadingUpdate, setDownloadingUpdate] = useState(false)

  // ---------- Flash helper (defined early to avoid TDZ) ----------
  const flash = useCallback((msg) => {
    setStatus(msg)
    if (statusTimer.current) clearTimeout(statusTimer.current)
    statusTimer.current = setTimeout(() => setStatus(null), 2200)
  }, [])

  // ---------- Nav auto-hide ----------
  const [showGreeting, setShowGreeting] = useState(() => !localStorage.getItem('greeted'))
  const [navVisible, setNavVisible] = useState(true)
  const navTimer = useRef(null)
  const resetNavTimer = useCallback(() => {
    setNavVisible(true)
    if (navTimer.current) clearTimeout(navTimer.current)
    navTimer.current = setTimeout(() => setNavVisible(false), 4000)
  }, [])

  // ---------- Refs ----------
  const audioRef = useRef(null)
  const audioCtxRef = useRef(null)
  const eqFiltersRef = useRef(null)
  const fileInputRef = useRef(null)
  const statusTimer = useRef(null)
  const sleepRef = useRef(null)
  const jamSyncRef = useRef(null)
  const mainRef = useRef(null)

  const theme = THEMES[themeKey] || THEMES.dark
  const accent = customAccent ? { name: 'Custom', color: customAccent, glow: customAccent + '66' } : (ACCENTS[accentKey] || ACCENTS.violet)
  const font = FONTS[fontKey] || FONTS.inter

  // ---------- Persist tracks ----------
  useEffect(() => {
    safeSetItem('tracks', JSON.stringify(tracks))
    idbSet('tracks', tracks).catch(() => {})
  }, [tracks])

  // ---------- Apply theme ----------
  useEffect(() => {
    const r = document.documentElement.style
    r.setProperty('--bg', theme.bg); r.setProperty('--bg-2', theme.bg2)
    r.setProperty('--bg-3', theme.bg3); r.setProperty('--bg-4', theme.bg4)
    r.setProperty('--surface', theme.surface); r.setProperty('--surface-2', theme.surface2)
    r.setProperty('--border', theme.border); r.setProperty('--text', theme.text)
    r.setProperty('--text-2', theme.text2); r.setProperty('--text-3', theme.text3)
    r.setProperty('--accent', accent.color); r.setProperty('--accent-glow', accent.glow)
    r.setProperty('--font-family', font.family)
    r.setProperty('--font-size-base', FONT_SIZES[fontSize] + 'px')
    document.body.style.fontFamily = font.family
    localStorage.setItem('theme', themeKey); localStorage.setItem('accent', accentKey)
    localStorage.setItem('customAccent', customAccent); localStorage.setItem('font', fontKey)
    localStorage.setItem('fontSize', fontSize); localStorage.setItem('navStyle', navStyle)
    localStorage.setItem('navSize', navSize); localStorage.setItem('glass', glassEffect)
    document.documentElement.classList.toggle('glass-on', glassEffect)
  }, [themeKey, accentKey, customAccent, fontKey, fontSize, navStyle, navSize, glassEffect, theme, accent, font])

  useEffect(() => {
    if (font.url && !document.getElementById('font-' + fontKey)) {
      const link = document.createElement('link')
      link.id = 'font-' + fontKey; link.rel = 'stylesheet'; link.href = font.url
      document.head.appendChild(link)
    }
  }, [fontKey, font])

  // ---------- Player auto-minimize ----------
  useEffect(() => {
    let timer = setTimeout(() => setPlayerMinimized(true), 8000)
    const reset = () => { setPlayerMinimized(false); clearTimeout(timer); timer = setTimeout(() => setPlayerMinimized(true), 8000) }
    window.addEventListener('touchstart', reset)
    window.addEventListener('click', reset)
    return () => { clearTimeout(timer); window.removeEventListener('touchstart', reset); window.removeEventListener('click', reset) }
  }, [])

  // ---------- Greeting fade ----------
  useEffect(() => {
    if (showGreeting) {
      const t = setTimeout(() => {
        setShowGreeting(false)
        localStorage.setItem('greeted', '1')
      }, 3500)
      return () => clearTimeout(t)
    }
  }, [showGreeting])

  // ---------- Nav auto-hide ----------
  useEffect(() => {
    resetNavTimer()
    const onScroll = () => resetNavTimer()
    const onTouch = () => resetNavTimer()
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('touchstart', onTouch)
    window.addEventListener('mousemove', onTouch)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('touchstart', onTouch)
      window.removeEventListener('mousemove', onTouch)
      if (navTimer.current) clearTimeout(navTimer.current)
    }
  }, [resetNavTimer])

  // ---------- Auto-check updates ----------
  useEffect(() => {
    const timer = setTimeout(async () => {
      setCheckingUpdate(true)
      try {
        const info = await checkForUpdate()
        if (info) { setUpdateInfo(info) }
      } catch (e) { /* ignore */ }
      setCheckingUpdate(false)
    }, 3000)
    return () => clearTimeout(timer)
  }, [])

  const manualCheckUpdate = useCallback(async () => {
    setCheckingUpdate(true)
    clearUpdateCache()
    try {
      const info = await checkForUpdate()
      if (info) { setUpdateInfo(info); flash('Update available: v' + info.version) }
      else { flash('You are on the latest version') }
    } catch (e) { flash('Update check failed') }
    setCheckingUpdate(false)
  }, [flash])

  const doUpdate = useCallback(async () => {
    if (!updateInfo) return
    setDownloadingUpdate(true)
    flash('Downloading update in background…')
    try {
      const result = await downloadAndInstall(updateInfo.downloadUrl)
      if (result?.status === 'installing') {
        flash('Download complete! Installing…')
      } else if (result?.status === 'opened') {
        flash('Opened download link')
      }
    } catch (e) {
      flash('Update failed: ' + (e?.message || 'unknown error'))
    } finally {
      setDownloadingUpdate(false)
    }
  }, [updateInfo, flash])

  // ---------- Audio ----------
  useEffect(() => {
    const audio = new Audio(); audio.volume = volume; audio.crossOrigin = 'anonymous'
    audioRef.current = audio
    const onTime = () => setProgress(audio.currentTime)
    const onMeta = () => setDuration(audio.duration || 0)
    const onEnd = () => { repeat ? (audio.currentTime = 0, audio.play()) : nextTrack() }
    audio.addEventListener('timeupdate', onTime); audio.addEventListener('loadedmetadata', onMeta); audio.addEventListener('ended', onEnd)
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => { audio.play(); setPlaying(true) })
      navigator.mediaSession.setActionHandler('pause', () => { audio.pause(); setPlaying(false) })
      navigator.mediaSession.setActionHandler('previoustrack', prevTrack)
      navigator.mediaSession.setActionHandler('nexttrack', nextTrack)
    }
    return () => {
      audio.removeEventListener('timeupdate', onTime); audio.removeEventListener('loadedmetadata', onMeta); audio.removeEventListener('ended', onEnd)
      audio.pause()
    }
  }, [])

  useEffect(() => { if (audioRef.current) audioRef.current.volume = muted ? 0 : volume }, [volume, muted])

  const setupEq = useCallback(() => {
    if (audioCtxRef.current) return
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const src = ctx.createMediaElementSource(audioRef.current)
      const bass = ctx.createBiquadFilter(); bass.type = 'lowshelf'; bass.frequency.value = 320
      const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1000; mid.Q.value = 1
      const treble = ctx.createBiquadFilter(); treble.type = 'highshelf'; treble.frequency.value = 3200
      src.connect(bass); bass.connect(mid); mid.connect(treble); treble.connect(ctx.destination)
      audioCtxRef.current = ctx; eqFiltersRef.current = { bass, mid, treble }
    } catch (e) { console.warn('EQ init failed', e) }
  }, [])

  useEffect(() => {
    if (eqFiltersRef.current) {
      eqFiltersRef.current.bass.gain.value = (eq.bass - 50) / 5
      eqFiltersRef.current.mid.gain.value = (eq.mid - 50) / 5
      eqFiltersRef.current.treble.gain.value = (eq.treble - 50) / 5
    }
  }, [eq])

  // ---------- Playback ----------
  const playTrack = useCallback((t) => {
    setCurrent(t); setProgress(0)
    const audio = audioRef.current
    if (audio && t.uri) {
      audio.src = t.uri; setupEq(); audio.play().catch(() => {}); setPlaying(true)
      if ('mediaSession' in navigator) navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, album: t.album })
    } else { setPlaying(true) }
    const sync = jamSyncRef.current
    if (sync && (jamRole === 'leader' || jamRole === 'admin') && jamMode === 'lobby') {
      sync.syncChangeTrack(t.id)
      setTimeout(() => sync.syncPlay(t.id, 0), 100)
    }
    // Send via WiFi Direct (offline) and PeerJS (online)
    if (jamMode === 'lobby' && (jamRole === 'leader' || jamRole === 'admin')) {
      sendJamSync({ type: 'changeTrack', trackId: t.id })
      setTimeout(() => sendJamSync({ type: 'play', trackId: t.id, position: 0 }), 100)
      sendOnlineJamSync({ type: 'changeTrack', trackId: t.id })
      setTimeout(() => sendOnlineJamSync({ type: 'play', trackId: t.id, position: 0 }), 100)
    }
  }, [setupEq, jamRole, jamMode])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (playing) { audio?.pause(); setPlaying(false)
      const sync = jamSyncRef.current
      if (sync && (jamRole === 'leader' || jamRole === 'admin') && jamMode === 'lobby') sync.syncPause(audio?.currentTime || 0)
      if (jamMode === 'lobby' && (jamRole === 'leader' || jamRole === 'admin')) sendJamSync({ type: 'pause', position: audio?.currentTime || 0 })
      if (jamMode === 'lobby' && (jamRole === 'leader' || jamRole === 'admin')) sendOnlineJamSync({ type: 'pause', position: audio?.currentTime || 0 })
    } else { if (audio?.src) audio.play().catch(() => {}); setPlaying(true)
      const sync = jamSyncRef.current
      if (sync && (jamRole === 'leader' || jamRole === 'admin') && jamMode === 'lobby') sync.syncPlay(current?.id, audio?.currentTime || 0)
      if (jamMode === 'lobby' && (jamRole === 'leader' || jamRole === 'admin')) sendJamSync({ type: 'play', trackId: current?.id, position: audio?.currentTime || 0 })
      if (jamMode === 'lobby' && (jamRole === 'leader' || jamRole === 'admin')) sendOnlineJamSync({ type: 'play', trackId: current?.id, position: audio?.currentTime || 0 })
    }
  }, [playing, current, jamRole, jamMode])

  const nextTrack = useCallback(() => {
    const idx = tracks.findIndex(t => t.id === current?.id)
    const next = shuffle ? tracks[Math.floor(Math.random() * tracks.length)] : tracks[(idx + 1) % tracks.length]
    if (next) playTrack(next)
  }, [tracks, current, shuffle, playTrack])

  const prevTrack = useCallback(() => {
    const idx = tracks.findIndex(t => t.id === current?.id)
    const prev = tracks[(idx - 1 + tracks.length) % tracks.length]
    if (prev) playTrack(prev)
  }, [tracks, current, playTrack])

  const onSeek = useCallback((e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const t = ((e.clientX - r.left) / r.width) * (duration || current?.duration || 1)
    if (audioRef.current?.src) audioRef.current.currentTime = t
    setProgress(t)
    const sync = jamSyncRef.current
    if (sync && (jamRole === 'leader' || jamRole === 'admin') && jamMode === 'lobby') sync.syncSeek(t)
  }, [duration, current, jamRole, jamMode])

  const toggleLike = useCallback((id) => {
    setLiked(prev => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      safeSetItem('liked', JSON.stringify([...n]))
      idbSet('liked', [...n]).catch(() => {})
      return n
    })
  }, [])

  // ---------- Profile ----------
  const saveProfile = useCallback((updates) => {
    setProfile(prev => {
      const n = { ...prev, ...updates }
      // Save small data to localStorage, photo to IndexedDB
      const { photo, ...small } = n
      safeSetItem('profile', JSON.stringify(small))
      if (photo) {
        idbSet('profilePhoto', photo).catch(e => console.warn('IDB save failed', e))
      } else {
        idbRemove('profilePhoto').catch(() => {})
      }
      return n
    })
  }, [])

  // Load photo and tracks from IndexedDB on mount
  useEffect(() => {
    idbGet('profilePhoto').then(photo => {
      if (photo) setProfile(prev => ({ ...prev, photo }))
    }).catch(() => {})
    idbGet('tracks').then(t => {
      if (t && Array.isArray(t) && t.length > 0) {
        setTracks(prev => prev.length === 0 ? t : prev)
      }
    }).catch(() => {})
  }, [])

  const onPhotoPicked = useCallback((e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      // Resize image to reduce size
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxSize = 256
        let w = img.width, h = img.height
        if (w > h) { h = Math.round(h * maxSize / w); w = maxSize }
        else { w = Math.round(w * maxSize / h); h = maxSize }
        canvas.width = w; canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        const resized = canvas.toDataURL('image/jpeg', 0.8)
        saveProfile({ photo: resized })
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }, [saveProfile])

  // ---------- Local scan ----------
  const scanLocal = useCallback(async () => {
    setScanning(true); setScanMsg('Scanning device…')
    try {
      const cap = window.Capacitor
      if (cap?.Plugins?.MusicScanner) {
        const res = await cap.Plugins.MusicScanner.scan()
        const found = res?.tracks || []
        if (found.length) { setTracks(found); setCurrent(found[0]); setScanMsg(`Found ${found.length} songs`); flash(`Found ${found.length} local songs`) }
        else { setScanMsg('No music found'); flash('No local music found') }
      } else { setScanMsg('Native scan unavailable (browser mode)'); flash('Use "Add files" in browser mode') }
    } catch (e) { setScanMsg('Scan failed'); flash('Scan failed: ' + (e?.message || '')) }
    finally { setScanning(false) }
  }, [flash])

  // ---------- File picker ----------
  const onFilesPicked = useCallback((e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const newTracks = files.map((f, i) => ({
      id: 'local-' + Date.now() + '-' + i,
      title: f.name.replace(/\.[^/.]+$/, ''),
      artist: 'Local file', album: 'Device', duration: 0,
      uri: URL.createObjectURL(f), file: f,
    }))
    // Detect duration for each file
    newTracks.forEach(t => {
      const audio = new Audio(t.uri)
      audio.addEventListener('loadedmetadata', () => {
        setTracks(prev => prev.map(x => x.id === t.id ? { ...x, duration: Math.floor(audio.duration || 0) } : x))
      })
    })
    setTracks(prev => [...newTracks, ...prev.filter(t => !String(t.id).startsWith('local-'))])
    flash(`Added ${newTracks.length} file(s)`)
    if (!current || String(current?.id || '').startsWith('f')) playTrack(newTracks[0])
    e.target.value = ''
  }, [current, flash, playTrack])

  // ---------- Offline download ----------
  const downloadTrack = useCallback(async (t) => {
    if (!t.uri) { flash('No audio source to download'); return }
    setDownloading(t.id)
    try {
      const res = await fetch(t.uri); const blob = await res.blob()
      const cap = window.Capacitor
      if (cap?.Plugins?.Filesystem) {
        const reader = new FileReader()
        reader.onloadend = async () => {
          const base64 = reader.result.split(',')[1]
          await cap.Plugins.Filesystem.writeFile({ path: `offline/${t.id}.mp3`, data: base64, directory: 'DATA', recursive: true })
          setOfflineSongs(prev => { const n = [...prev.filter(x => x.id !== t.id), { ...t, offline: true }]; localStorage.setItem('offline', JSON.stringify(n)); return n })
          flash(`Downloaded: ${t.title}`)
        }
        reader.readAsDataURL(blob)
      } else {
        const url = URL.createObjectURL(blob); const a = document.createElement('a')
        a.href = url; a.download = `${t.title}.mp3`; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url)
        setOfflineSongs(prev => { const n = [...prev.filter(x => x.id !== t.id), { ...t, offline: true }]; localStorage.setItem('offline', JSON.stringify(n)); return n })
        flash(`Downloaded: ${t.title}`)
      }
    } catch (e) { flash('Download failed') }
    finally { setDownloading(null) }
  }, [flash])

  // ---------- Sleep timer ----------
  useEffect(() => {
    if (sleepTimer > 0) {
      if (sleepRef.current) clearTimeout(sleepRef.current)
      sleepRef.current = setTimeout(() => { audioRef.current?.pause(); setPlaying(false); flash('Sleep timer: playback stopped'); setSleepTimer(0) }, sleepTimer * 60 * 1000)
    }
    return () => { if (sleepRef.current) clearTimeout(sleepRef.current) }
  }, [sleepTimer, flash])

  // ---------- Jam sync ----------
  useEffect(() => {
    if (jamMode === 'lobby' && jamCode) {
      const role = jamRole
      const sync = new JamSync(role, (msg) => {
        if (role === 'member' || role === 'admin') {
          const audio = audioRef.current
          switch (msg.type) {
            case 'play':
              if (msg.trackId) {
                const t = tracks.find(t => t.id === msg.trackId)
                if (t) { setCurrent(t); if (audio && t.uri) { audio.src = t.uri } }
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
              if (t) { setCurrent(t); setProgress(0); if (audio && t.uri) { audio.src = t.uri } }
              break
            case 'heartbeat':
              if (audio && !audio.paused && msg.position != null) {
                const now = Date.now()
                const latency = (now - msg.serverTime) / 2
                const expected = msg.position + latency / 1000
                const drift = Math.abs(audio.currentTime - expected)
                if (drift > 0.5) { audio.currentTime = expected; setProgress(expected) }
              }
              break
            case 'state':
              if (msg.trackId) {
                const t = tracks.find(t => t.id === msg.trackId)
                if (t) { setCurrent(t); if (audio && t.uri) { audio.src = t.uri } }
              }
              if (audio && msg.position != null) audio.currentTime = msg.position
              if (msg.playing) { audio?.play().catch(() => {}); setPlaying(true) }
              else { audio?.pause(); setPlaying(false) }
              break
            default: break
          }
        }
      })
      const bcOk = sync.initBroadcast(jamCode)
      jamSyncRef.current = sync
      if (role === 'leader' || role === 'admin') {
        sync.startHeartbeat(() => ({
          trackId: current?.id,
          position: audioRef.current?.currentTime || 0,
          playing,
        }))
      }
      if (bcOk) flash('Jam sync active (local mode)')
      return () => {
        sync.destroy()
        jamSyncRef.current = null
      }
    }
  }, [jamMode, jamCode, jamRole])

  // ---------- Jam helpers ----------
  const generateCode = () => Math.random().toString(36).substring(2, 8).toUpperCase()
  const startJam = useCallback((type) => {
    setJamType(type); setJamMode('create')
    const code = generateCode(); setJamCode(code)
    setJamRole('leader')
    setJamParticipants([{ id: 'me', name: profile.name, photo: profile.photo, role: 'leader' }])
    setJamConnected(false)
    flash(`Jam created! Code: ${code}`)
    // Start PeerJS for online jam
    if (type === 'online') {
      setTimeout(() => startOnlineJam(code), 200)
    }
  }, [profile, flash, startOnlineJam])
  const joinJam = useCallback(() => {
    if (!jamInput.trim()) { flash('Enter a jam code'); return }
    const code = jamInput.toUpperCase()
    setJamCode(code); setJamMode('lobby')
    setJamRole('member')
    setJamParticipants([
      { id: 'host', name: 'Host', photo: null, role: 'leader' },
      { id: 'me', name: profile.name, photo: profile.photo, role: 'member' },
    ])
    setJamConnected(true)
    flash(`Joined jam: ${code}`)
    // Join via PeerJS for online jam
    if (jamType === 'online') {
      joinOnlineJam(code)
    }
  }, [jamInput, profile, flash, jamType, joinOnlineJam])
  const leaveJam = useCallback(() => {
    setJamMode(null); setJamCode(''); setJamInput(''); setJamParticipants([])
    setJamConnected(false); setJamRole('member')
    flash('Left jam session')
  }, [flash])
  const promoteToAdmin = useCallback((pid) => {
    setJamParticipants(prev => prev.map(p => p.id === pid ? { ...p, role: 'admin' } : p))
    flash('Promoted to admin')
  }, [flash])
  const copyCode = useCallback(() => {
    navigator.clipboard?.writeText(jamCode).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000) })
  }, [jamCode])

  // ---------- WiFi Direct (offline jam) ----------
  const scanWifiPeers = useCallback(async () => {
    const cap = window.Capacitor
    if (!cap?.Plugins?.WifiDirect) {
      flash('WiFi Direct not available (browser mode). Use two tabs to test.')
      return
    }
    try {
      // Request permissions first
      const permRes = await cap.Plugins.WifiDirect.requestPermissions()
      if (!permRes.granted) {
        flash('Permission denied. Go to Settings > Apps > SpotifyClone > Permissions')
        return
      }
      const res = await cap.Plugins.WifiDirect.discoverPeers()
      flash(`Found ${res.count} nearby devices`)
      // Show peers in a list
      if (res.peers && res.peers.length > 0) {
        const peerList = res.peers.map(p => p.name).join(', ')
        flash(`Found: ${peerList}`)
      }
    } catch (e) {
      flash('WiFi Direct scan failed: ' + (e?.message || ''))
    }
  }, [flash])

  const connectToPeer = useCallback(async (address) => {
    const cap = window.Capacitor
    if (!cap?.Plugins?.WifiDirect) return
    try {
      const res = await cap.Plugins.WifiDirect.connect({ address })
      setJamConnected(true)
      flash('Connected! You can now sync playback.')
      // Listen for messages
      cap.Plugins.WifiDirect.addListener('jamMessage', (data) => {
        try {
          const msg = JSON.parse(data.message)
          const audio = audioRef.current
          if (msg.type === 'play') {
            if (msg.trackId) {
              const t = tracks.find(t => t.id === msg.trackId)
              if (t) { setCurrent(t); if (audio && t.uri) audio.src = t.uri }
            }
            if (audio && msg.position != null) audio.currentTime = msg.position
            audio?.play().catch(() => {})
            setPlaying(true)
          } else if (msg.type === 'pause') {
            audio?.pause()
            if (msg.position != null && audio) audio.currentTime = msg.position
            setPlaying(false)
          } else if (msg.type === 'seek') {
            if (audio && msg.position != null) audio.currentTime = msg.position
            setProgress(msg.position || 0)
          } else if (msg.type === 'changeTrack') {
            const t = tracks.find(t => t.id === msg.trackId)
            if (t) { setCurrent(t); setProgress(0); if (audio && t.uri) audio.src = t.uri }
          }
        } catch (e) { console.warn('Jam message parse error', e) }
      })
    } catch (e) {
      flash('Connection failed: ' + (e?.message || ''))
    }
  }, [tracks, flash])

  const sendJamSync = useCallback((msg) => {
    const cap = window.Capacitor
    if (cap?.Plugins?.WifiDirect) {
      cap.Plugins.WifiDirect.sendMessage({ message: JSON.stringify(msg) }).catch(() => {})
    }
  }, [])

  // ---------- Online Jam (WebRTC via PeerJS) ----------
  const peerRef = useRef(null)
  const connectionsRef = useRef([])

  const startOnlineJam = useCallback((code) => {
    if (!window.Peer) {
      flash('PeerJS not loaded. Check internet connection.')
      return
    }
    const peer = new window.Peer('jam-' + code + '-' + Math.random().toString(36).substring(2, 6))
    peerRef.current = peer

    peer.on('open', (id) => {
      flash('Online jam ready. Share code: ' + code)
    })

    peer.on('connection', (conn) => {
      connectionsRef.current.push(conn)
      conn.on('data', (data) => {
        handleOnlineJamMessage(data)
      })
      conn.on('close', () => {
        connectionsRef.current = connectionsRef.current.filter(c => c !== conn)
      })
    })

    peer.on('error', (err) => {
      flash('Peer error: ' + err.type)
    })
  }, [flash])

  const joinOnlineJam = useCallback((code) => {
    if (!window.Peer) {
      flash('PeerJS not loaded. Check internet connection.')
      return
    }
    const peer = new window.Peer()
    peerRef.current = peer

    peer.on('open', () => {
      const conn = peer.connect('jam-' + code)
      connectionsRef.current.push(conn)
      conn.on('open', () => {
        setJamConnected(true)
        flash('Connected to online jam!')
      })
      conn.on('data', (data) => {
        handleOnlineJamMessage(data)
      })
      conn.on('close', () => {
        setJamConnected(false)
        flash('Disconnected from jam')
      })
    })

    peer.on('error', (err) => {
      flash('Connection failed: ' + err.type)
    })
  }, [flash])

  const handleOnlineJamMessage = useCallback((data) => {
    const audio = audioRef.current
    switch (data.type) {
      case 'play':
        if (data.trackId) {
          const t = tracks.find(t => t.id === data.trackId)
          if (t) { setCurrent(t); if (audio && t.uri) audio.src = t.uri }
        }
        if (audio && data.position != null) audio.currentTime = data.position
        audio?.play().catch(() => {})
        setPlaying(true)
        break
      case 'pause':
        audio?.pause()
        if (data.position != null && audio) audio.currentTime = data.position
        setPlaying(false)
        break
      case 'seek':
        if (audio && data.position != null) audio.currentTime = data.position
        setProgress(data.position || 0)
        break
      case 'changeTrack':
        const t = tracks.find(t => t.id === data.trackId)
        if (t) { setCurrent(t); setProgress(0); if (audio && t.uri) audio.src = t.uri }
        break
      default: break
    }
  }, [tracks])

  const sendOnlineJamSync = useCallback((msg) => {
    connectionsRef.current.forEach(conn => {
      try { conn.send(msg) } catch (e) { /* not ready */ }
    })
  }, [])

  // Update startJam to use PeerJS for online
  const originalStartJam = startJam
  const startJamWithPeer = useCallback((type) => {
    originalStartJam(type)
    if (type === 'online') {
      // Will be called after code is generated
      setTimeout(() => {
        const code = jamCode || generateCode()
        startOnlineJam(code)
      }, 100)
    }
  }, [originalStartJam, jamCode])

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    if (!q) return tracks
    return tracks.filter(t => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || (t.album || '').toLowerCase().includes(q))
  }, [tracks, query])

  const likedCurrent = liked.has(current?.id)

  // ---------- Views ----------
  const renderHome = () => (
    <div className="view fade-in">
      <div className="home-header">
        <div>
          <h1>Home</h1>
          <p className="home-sub">{tracks.length} songs in your library</p>
        </div>
        <Avatar profile={profile} size={36} onClick={() => setView('settings')} />
      </div>
      <div className="hero-chips" style={{ marginBottom: 16 }}>
        <span className="chip" onClick={scanLocal}><Scan size={14} /> Scan device</span>
        <span className="chip" onClick={() => fileInputRef.current?.click()}><Upload size={14} /> Add files</span>
        <span className="chip" onClick={() => setJamMode('create')}><Radio size={14} /> Start Jam</span>
      </div>
      <h2 className="section-title"><Sparkles size={18} /> Quick picks</h2>
      <div className="track-grid">
        {tracks.slice(0, 6).map(t => (
          <div className="track-card" key={t.id} onClick={() => playTrack(t)}>
            <div className="cover"><Music size={32} /></div>
            <div className="title">{t.title}</div>
            <div className="artist">{t.artist}</div>
          </div>
        ))}
      </div>
      <h2 className="section-title">Recently played</h2>
      <div className="track-list">
        {tracks.slice(0, 8).map((t, i) => (
          <TrackRow key={t.id} t={t} idx={i} active={current?.id === t.id} onPlay={() => playTrack(t)} onLike={toggleLike} liked={liked.has(t.id)} />
        ))}
      </div>
    </div>
  )

  const renderSearch = () => (
    <div className="view fade-in">
      <div className="search-bar">
        <Search size={18} />
        <input placeholder="Search songs, artists, albums…" value={query} onChange={e => setQuery(e.target.value)} />
        {query && <button className="clear-btn" onClick={() => setQuery('')}><X size={16} /></button>}
      </div>
      <div className="genre-row">
        {GENRES.map(g => (<span className="chip" key={g} onClick={() => setQuery(g === 'All' ? '' : g)}>{g}</span>))}
      </div>
      <h2 className="section-title">Results · {filtered.length}</h2>
      <div className="track-list">
        {filtered.map((t, i) => (
          <TrackRow key={t.id} t={t} idx={i} active={current?.id === t.id} onPlay={() => playTrack(t)} onLike={toggleLike} liked={liked.has(t.id)} />
        ))}
        {filtered.length === 0 && <div className="empty">No matches found.</div>}
      </div>
    </div>
  )

  const renderLibrary = () => (
    <div className="view fade-in">
      <h1 className="page-title">Your Library</h1>
      <div className="lib-tabs">
        <span className="chip active">All ({tracks.length})</span>
        <span className="chip" onClick={() => flash('Liked songs')}>Liked ({liked.size})</span>
        <span className="chip" onClick={() => flash('Offline')}>Offline ({offlineSongs.length})</span>
      </div>
      <div className="track-list">
        {tracks.map((t, i) => (
          <TrackRow key={t.id} t={t} idx={i} active={current?.id === t.id} onPlay={() => playTrack(t)} onLike={toggleLike} liked={liked.has(t.id)} />
        ))}
        {tracks.length === 0 && <div className="empty">No songs yet. Scan your device or add files.</div>}
      </div>
      {offlineSongs.length > 0 && (
        <>
          <h2 className="section-title"><HardDrive size={18} /> Offline downloads</h2>
          <div className="track-list">
            {offlineSongs.map((t, i) => (
              <TrackRow key={t.id} t={t} idx={i} active={current?.id === t.id} onPlay={() => playTrack(t)} onLike={toggleLike} liked={liked.has(t.id)} />
            ))}
          </div>
        </>
      )}
    </div>
  )

  const renderJam = () => (
    <div className="view fade-in">
      <h1 className="page-title">Local Jam</h1>
      <p className="page-sub">Listen together in real time. Works offline (nearby) or online (remote).</p>
      {!jamMode && (
        <div className="jam-home">
          <div className="jam-card" onClick={() => startJam('offline')}>
            <div className="jam-icon offline"><Radio size={32} /></div>
            <div className="jam-info"><div className="jam-title">Offline Jam</div><div className="jam-sub">Connect via Wi-Fi Direct / Bluetooth. No internet needed. Encrypted peer-to-peer.</div></div>
            <ChevronRight size={20} />
          </div>
          <div className="jam-card" onClick={() => startJam('online')}>
            <div className="jam-icon online"><Wifi size={32} /></div>
            <div className="jam-info"><div className="jam-title">Online Jam</div><div className="jam-sub">Private tunnel between you and friends. Listen together from anywhere.</div></div>
            <ChevronRight size={20} />
          </div>
          <div className="jam-card" onClick={() => setJamMode('join')}>
            <div className="jam-icon join"><QrCode size={32} /></div>
            <div className="jam-info"><div className="jam-title">Join a Jam</div><div className="jam-sub">Enter a code or scan a QR to join an existing session.</div></div>
            <ChevronRight size={20} />
          </div>
        </div>
      )}
      {jamMode === 'create' && (
        <div className="jam-create fade-in">
          <div className="jam-type-badge">{jamType === 'offline' ? 'Offline Jam' : 'Online Jam'}</div>
          <h2 className="jam-code-title">Your Jam Code</h2>
          <div className="jam-code">{jamCode}</div>
          <div className="jam-qr"><QrCode size={120} /><div className="qr-hint">Scan to join</div></div>
          <div className="jam-actions">
            <button className="btn-primary" onClick={copyCode}>{copied ? <Check size={18} /> : <Copy size={18} />} {copied ? 'Copied!' : 'Copy code'}</button>
            <button className="btn-primary" onClick={() => { setJamMode('lobby'); flash('Jam started') }}><Play size={18} /> Start Jam</button>
            <button className="btn-ghost" onClick={leaveJam}><X size={18} /> Cancel</button>
          </div>
          <div className="info-card">
            <Info size={18} />
            <div><div className="ic-title">How it works</div><div className="ic-sub">{jamType === 'offline' ? 'Friends nearby can join with the code. Encrypted peer-to-peer via WiFi Direct. No internet required.' : 'Share the code with friends anywhere. A private tunnel is created between devices. Listen in sync.'}</div></div>
          </div>
          {jamType === 'offline' && (
            <div className="info-card" style={{ marginTop: 8 }}>
              <Radio size={18} />
              <div><div className="ic-title">Offline mode</div><div className="ic-sub">Uses WiFi Direct to connect devices directly. No router or internet needed. Both devices must have WiFi enabled.</div></div>
            </div>
          )}
          <div className="info-card" style={{ marginTop: 8 }}>
            <Zap size={18} />
            <div><div className="ic-title">Test it now</div><div className="ic-sub">Open this app in two browser tabs. Create a jam in one, join with the code in the other. Playback syncs in real time via BroadcastChannel.</div></div>
          </div>
        </div>
      )}
      {jamMode === 'join' && (
        <div className="jam-join fade-in">
          <h2 className="jam-code-title">Join a Jam</h2>
          <input className="jam-input" placeholder="Enter 6-digit code" value={jamInput} onChange={e => setJamInput(e.target.value.toUpperCase())} maxLength={6} />
          <div className="jam-actions">
            <button className="btn-primary" onClick={joinJam}><Wifi size={18} /> Join</button>
            <button className="btn-ghost" onClick={() => setJamMode(null)}><X size={18} /> Back</button>
          </div>
        </div>
      )}
      {jamMode === 'lobby' && (
        <div className="jam-lobby fade-in">
          <div className="lobby-header">
            <div className="lobby-code">{jamCode}</div>
            <div className="lobby-status">
              <span className={`status-dot ${jamConnected ? 'connected' : 'waiting'}`} />
              {jamConnected ? 'Synced' : 'Waiting for peers…'}
              {jamSyncRef.current && <span className="sync-badge">Live sync</span>}
            </div>
          </div>
          <h3 className="section-title"><Users size={18} /> Participants ({jamParticipants.length})</h3>
          <div className="participant-list">
            {jamParticipants.map(p => (
              <div className="participant" key={p.id}>
                <Avatar profile={p} size={36} />
                <div className="p-info">
                  <div className="p-name">{p.name} {p.id === 'me' && '(you)'}</div>
                  <div className="p-role">{p.role === 'leader' && <><Crown size={12} /> Leader</>}{p.role === 'admin' && <><Shield size={12} /> Admin</>}{p.role === 'member' && 'Member'}</div>
                </div>
                {jamRole === 'leader' && p.id !== 'me' && p.role === 'member' && (
                  <button className="promote-btn" onClick={() => promoteToAdmin(p.id)}>Make admin</button>
                )}
              </div>
            ))}
          </div>
          <div className="info-card">
            <Signal size={18} />
            <div><div className="ic-title">Synced playback</div><div className="ic-sub">{jamRole === 'leader' || jamRole === 'admin' ? 'You control playback. Changes sync to all participants.' : 'The leader controls playback. You listen in sync.'}</div></div>
          </div>
          <div className="jam-actions">
            {jamRole === 'leader' && (<button className="btn-primary" onClick={() => flash('Now playing for everyone')}><Play size={18} /> Play for all</button>)}
            <button className="btn-ghost danger" onClick={leaveJam}><LogOut size={18} /> Leave Jam</button>
          </div>
        </div>
      )}
    </div>
  )

  const renderSettings = () => (
    <div className="view fade-in">
      <h1 className="page-title">Settings</h1>
      {/* Profile */}
      <div className="settings-group">
        <div className="settings-title">Profile</div>
        <div className="profile-card">
          <Avatar profile={profile} size={64} onClick={() => profileFileRef.current?.click()} />
          <div className="profile-info">
            {editingProfile ? (
              <>
                <input className="profile-input" value={profile.name} onChange={e => saveProfile({ name: e.target.value })} placeholder="Your name" />
                <input className="profile-input" value={profile.bio} onChange={e => saveProfile({ bio: e.target.value })} placeholder="Bio (optional)" />
                <button className="btn-small" onClick={() => setEditingProfile(false)}>Done</button>
              </>
            ) : (
              <>
                <div className="profile-name">{profile.name}</div>
                <div className="profile-bio">{profile.bio || 'No bio yet'}</div>
                <button className="btn-small" onClick={() => setEditingProfile(true)}>Edit profile</button>
              </>
            )}
          </div>
        </div>
        <input ref={profileFileRef} type="file" accept="image/*" hidden onChange={onPhotoPicked} />
      </div>
      {/* Music source */}
      <div className="settings-group">
        <div className="settings-title">Music source</div>
        <button className="settings-row" onClick={scanLocal} disabled={scanning}>
          <Scan size={20} /><div className="sr-text"><div className="sr-title">{scanning ? 'Scanning…' : 'Scan device for music'}</div><div className="sr-sub">{scanMsg || 'Reads songs from phone storage (MediaStore)'}</div></div><ChevronRight size={18} />
        </button>
        <button className="settings-row" onClick={() => fileInputRef.current?.click()}>
          <Upload size={20} /><div className="sr-text"><div className="sr-title">Add audio files</div><div className="sr-sub">Pick files manually (works everywhere)</div></div><ChevronRight size={18} />
        </button>
        <button className="settings-row" onClick={() => flash('Spotify import: connect account (OAuth) — coming soon')}>
          <Cloud size={20} /><div className="sr-text"><div className="sr-title">Import from Spotify</div><div className="sr-sub">Connect Spotify account (OAuth)</div></div><ChevronRight size={18} />
        </button>
        <button className="settings-row danger" onClick={() => { setTracks(FALLBACK_TRACKS); flash('Library reset') }}>
          <Trash2 size={20} /><div className="sr-text"><div className="sr-title">Reset library</div><div className="sr-sub">Clear all scanned songs</div></div>
        </button>
      </div>
      {/* Customization */}
      <div className="settings-group">
        <div className="settings-title">Customization</div>
        <div className="settings-title" style={{ marginTop: 0, fontSize: 11 }}>Theme</div>
        <div className="theme-grid">
          {Object.entries(THEMES).map(([k, t]) => (
            <button key={k} className={`theme-chip ${themeKey === k ? 'active' : ''}`}
              style={{ background: t.bg, color: t.text, borderColor: themeKey === k ? accent.color : t.border }}
              onClick={() => setThemeKey(k)}>
              <span className="theme-dot" style={{ background: t.bg2 }} />{t.name}
            </button>
          ))}
        </div>
        <div className="settings-title" style={{ marginTop: 12, fontSize: 11 }}>Accent color</div>
        <div className="accent-row">
          {Object.entries(ACCENTS).map(([k, a]) => (
            <button key={k} className={`accent-dot ${accentKey === k && !customAccent ? 'active' : ''}`}
              style={{ background: a.color, boxShadow: accentKey === k && !customAccent ? `0 0 0 3px ${a.glow}` : 'none' }}
              onClick={() => { setAccentKey(k); setCustomAccent('') }} title={a.name} />
          ))}
          <div className="custom-color-picker">
            <input type="color" value={customAccent || accent.color}
              onChange={e => { setCustomAccent(e.target.value); setAccentKey('') }}
              title="Custom RGB color" />
            <span className="cc-label">Custom</span>
          </div>
        </div>
        <div className="settings-title" style={{ marginTop: 12, fontSize: 11 }}>Font family</div>
        <div className="font-row">
          {Object.entries(FONTS).map(([k, f]) => (
            <button key={k} className={`font-chip ${fontKey === k ? 'active' : ''}`}
              style={{ fontFamily: f.family }} onClick={() => setFontKey(k)}>{f.name}</button>
          ))}
        </div>
        <div className="settings-title" style={{ marginTop: 12, fontSize: 11 }}>Font size</div>
        <div className="font-row">
          {Object.entries(FONT_SIZES).map(([k, v]) => (
            <button key={k} className={`font-chip ${fontSize === k ? 'active' : ''}`}
              onClick={() => setFontSize(k)} style={{ fontSize: v - 2 }}>{k}</button>
          ))}
        </div>
        <div className="settings-title" style={{ marginTop: 12, fontSize: 11 }}>Navigation bar style</div>
        <div className="font-row">
          {[
            { key: 'default', label: 'Default (full width)' },
            { key: 'island', label: 'Dynamic Island (floating pill)' },
            { key: 'compact', label: 'Compact (small icons)' },
          ].map(({ key, label }) => (
            <button key={key} className={`font-chip ${navStyle === key ? 'active' : ''}`}
              onClick={() => setNavStyle(key)}>{label}</button>
          ))}
        </div>
        <div className="settings-title" style={{ marginTop: 12, fontSize: 11 }}>Navigation bar size</div>
        <div className="font-row">
          {['small', 'medium', 'large'].map(s => (
            <button key={s} className={`font-chip ${navSize === s ? 'active' : ''}`}
              onClick={() => setNavSize(s)}>{s}</button>
          ))}
        </div>
        <div className="settings-title" style={{ marginTop: 12, fontSize: 11 }}>Glass effect</div>
        <button className="settings-row" onClick={() => setGlassEffect(g => !g)}>
          <Sliders size={20} /><div className="sr-text"><div className="sr-title">Glassmorphism</div><div className="sr-sub">{glassEffect ? 'On — frosted glass UI' : 'Off — solid backgrounds'}</div></div><div className="toggle">{glassEffect ? 'On' : 'Off'}</div>
        </button>
      </div>
      {/* (Theme/Accent/Font moved to Customization section above) */}
      {/* Equalizer */}
      <div className="settings-group">
        <div className="settings-title">Equalizer</div>
        <button className="settings-row" onClick={() => setShowEq(s => !s)}>
          <Sliders size={20} /><div className="sr-text"><div className="sr-title">Equalizer</div><div className="sr-sub">Bass / Mid / Treble (Web Audio)</div></div>
          <ChevronRight size={18} style={{ transform: showEq ? 'rotate(90deg)' : 'none', transition: '0.2s' }} />
        </button>
        {showEq && (
          <div className="eq-panel fade-in">
            {['bass', 'mid', 'treble'].map(b => (
              <div className="eq-row" key={b}>
                <span>{b}</span>
                <input type="range" min="0" max="100" value={eq[b]} onChange={e => setEq(prev => ({ ...prev, [b]: +e.target.value }))} />
                <span>{eq[b]}</span>
              </div>
            ))}
            <div className="eq-hint">Connect headphones for best results.</div>
          </div>
        )}
      </div>
      {/* Playback */}
      <div className="settings-group">
        <div className="settings-title">Playback</div>
        <button className="settings-row" onClick={() => { const opts = [0, 15, 30, 45, 60]; const i = opts.indexOf(sleepTimer); setSleepTimer(opts[(i + 1) % opts.length]) }}>
          <Clock size={20} /><div className="sr-text"><div className="sr-title">Sleep timer</div><div className="sr-sub">{sleepTimer ? `Stops in ${sleepTimer} min` : 'Off — tap to set'}</div></div><ChevronRight size={18} />
        </button>
        <button className="settings-row" onClick={() => setShuffle(s => !s)}>
          <Shuffle size={20} /><div className="sr-text"><div className="sr-title">Shuffle</div><div className="sr-sub">{shuffle ? 'On' : 'Off'}</div></div><div className="toggle">{shuffle ? 'On' : 'Off'}</div>
        </button>
        <button className="settings-row" onClick={() => setRepeat(r => !r)}>
          <Repeat size={20} /><div className="sr-text"><div className="sr-title">Repeat</div><div className="sr-sub">{repeat ? 'On' : 'Off'}</div></div><div className="toggle">{repeat ? 'On' : 'Off'}</div>
        </button>
        <button className="settings-row" onClick={() => setBgPlayback(b => !b)}>
          <Bell size={20} /><div className="sr-text"><div className="sr-title">Background playback</div><div className="sr-sub">{bgPlayback ? 'On — keeps playing when screen off' : 'Off'}</div></div><div className="toggle">{bgPlayback ? 'On' : 'Off'}</div>
        </button>
        <div className="settings-row static">
          <Headphones size={20} /><div className="sr-text"><div className="sr-title">Download quality</div><div className="sr-sub">{downloadQuality}</div></div>
          <select value={downloadQuality} onChange={e => setDownloadQuality(e.target.value)}
            style={{ background: 'var(--surface-2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: '6px 10px' }}>
            <option value="low">Low (64kbps)</option>
            <option value="medium">Medium (128kbps)</option>
            <option value="high">High (320kbps)</option>
          </select>
        </div>
      </div>
      {/* App updates */}
      <div className="settings-group">
        <div className="settings-title">App updates</div>
        <button className="settings-row" onClick={manualCheckUpdate} disabled={checkingUpdate}>
          <Download size={20} /><div className="sr-text"><div className="sr-title">{checkingUpdate ? 'Checking…' : 'Check for updates'}</div><div className="sr-sub">Current version: v{APP_VERSION} · GitHub releases</div></div><ChevronRight size={18} />
        </button>
        {updateInfo && (
          <div className="info-card fade-in">
            <Zap size={18} />
            <div><div className="ic-title">v{updateInfo.version} available</div><div className="ic-sub">{updateInfo.releaseNotes?.slice(0, 120) || 'New version available'}</div></div>
            <button className="btn-primary small" onClick={doUpdate} disabled={downloadingUpdate} style={{ marginLeft: 'auto' }}>{downloadingUpdate ? <span className="spinner" /> : 'Update'}</button>
          </div>
        )}
      </div>
      {/* Updates */}
      <div className="settings-group">
        <div className="settings-title">Updates</div>
        <div className="settings-row static">
          <Download size={20} /><div className="sr-text"><div className="sr-title">Current version</div><div className="sr-sub">v{APP_VERSION}</div></div>
        </div>
        <button className="settings-row" onClick={manualCheckUpdate} disabled={checkingUpdate}>
          <Zap size={20} /><div className="sr-text"><div className="sr-title">{checkingUpdate ? 'Checking…' : 'Sync for updates'}</div><div className="sr-sub">Checks GitHub releases for new versions</div></div><ChevronRight size={18} />
        </button>
        {updateInfo && (
          <div className="info-card fade-in">
            <Zap size={18} />
            <div><div className="ic-title">v{updateInfo.version} available</div><div className="ic-sub">{updateInfo.releaseNotes?.slice(0, 200) || 'New version available'}</div></div>
            <button className="btn-primary small" onClick={doUpdate} disabled={downloadingUpdate} style={{ marginLeft: 'auto' }}>{downloadingUpdate ? <span className="spinner" /> : 'Update'}</button>
          </div>
        )}
        <div className="settings-row static">
          <Info size={20} /><div className="sr-text"><div className="sr-title">Update history</div><div className="sr-sub">v0.4.0 → current. Previous versions available on GitHub releases.</div></div>
        </div>
      </div>
      {/* About */}
      <div className="settings-group">
        <div className="settings-title">About</div>
        <div className="settings-row static">
          <Info size={20} /><div className="sr-text"><div className="sr-title">SpotifyClone v{APP_VERSION}</div><div className="sr-sub">Free music app · All premium features unlocked · No subscription · No cloud</div></div>
        </div>
        <div className="settings-row static">
          <Zap size={20} /><div className="sr-text"><div className="sr-title">Offline songs: {offlineSongs.length}</div><div className="sr-sub">Stored on device via Filesystem API</div></div>
        </div>
      </div>
    </div>
  )

  const views = { home: renderHome, search: renderSearch, library: renderLibrary, jam: renderJam, settings: renderSettings }

  const greeting = (() => {
    const h = new Date().getHours()
    if (h < 12) return 'Good morning'
    if (h < 17) return 'Good afternoon'
    if (h < 21) return 'Good evening'
    return 'Good night'
  })()

  return (
    <div className="app" style={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-base)' }}>
      {/* Greeting removed per user request */}
      {updateInfo && (
        <div className="update-banner fade-in">
          <div className="ub-info">
            <Zap size={18} />
            <div><div className="ub-title">Update available: v{updateInfo.version}</div><div className="ub-sub">You're on v{APP_VERSION}. Tap to update.</div></div>
          </div>
          <div className="ub-actions">
            <button className="btn-primary small" onClick={doUpdate} disabled={downloadingUpdate}>{downloadingUpdate ? <span className="spinner" /> : <Download size={16} />} Update</button>
            <button className="icon-btn" onClick={() => setUpdateInfo(null)}><X size={16} /></button>
          </div>
        </div>
      )}
      <main className="main" ref={mainRef}>
        {views[view]()}
      </main>
      <footer className={`player ${playerMinimized ? 'minimized' : ''}`} onClick={() => setPlayerMinimized(false)}>
        {playerMinimized ? (
          <div className="player-mini">
            <div className="cover-sm"><Music size={16} /></div>
            <div className="mini-meta">
              <div className="title">{current?.title}</div>
            </div>
            <button className="play-sm" onClick={(e) => { e.stopPropagation(); togglePlay() }}>{playing ? <Pause size={14} /> : <Play size={14} />}</button>
            <button className="mini-close" onClick={(e) => { e.stopPropagation(); setPlayerMinimized(false) }}><ChevronRight size={14} /></button>
          </div>
        ) : (
        <>
        <div className="now">
          <div className="cover"><Music size={22} /></div>
          <div className="meta">
            <div className="title">{current?.title}</div>
            <div className="artist">{current?.artist}</div>
          </div>
          <LikeButton liked={likedCurrent} onClick={() => toggleLike(current?.id)} />
          <button className="icon-btn" onClick={() => downloadTrack(current)} title="Download for offline" disabled={downloading === current?.id}>
            {downloading === current?.id ? <span className="spinner" /> : <Download size={18} />}
          </button>
        </div>
        <div className="controls">
          <div className="buttons">
            <button className={`ctl ${shuffle ? 'active' : ''}`} onClick={() => setShuffle(s => !s)}><Shuffle size={16} /></button>
            <button className="ctl" onClick={prevTrack}><SkipBack size={18} /></button>
            <button className="play" onClick={togglePlay}>{playing ? <Pause size={18} /> : <Play size={18} />}</button>
            <button className="ctl" onClick={nextTrack}><SkipForward size={18} /></button>
            <button className={`ctl ${repeat ? 'active' : ''}`} onClick={() => setRepeat(r => !r)}><Repeat size={16} /></button>
          </div>
          <div className="progress">
            <span>{fmt(progress)}</span>
            <div className="bar" onClick={onSeek}>
              <div className="fill" style={{ width: `${(progress / (duration || current?.duration || 1)) * 100}%` }} />
              <div className="knob" style={{ left: `${(progress / (duration || current?.duration || 1)) * 100}%` }} />
            </div>
            <span>{fmt(duration || current?.duration)}</span>
          </div>
        </div>
        <div className="volume">
          <button className="ctl" onClick={() => setMuted(m => !m)}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
          <div className="bar" onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setVolume((e.clientX - r.left) / r.width); setMuted(false) }}>
            <div className="fill" style={{ width: `${muted ? 0 : volume * 100}%` }} />
          </div>
        </div>
        </>
        )}
      </footer>
      <nav className={`bottom-nav ${navVisible ? 'visible' : 'hidden'} style-${navStyle} size-${navSize}`}>
        {[
          { id: 'home', icon: Home, label: 'Home' },
          { id: 'search', icon: Search, label: 'Search' },
          { id: 'library', icon: Library, label: 'Library' },
          { id: 'jam', icon: Radio, label: 'Jam' },
          { id: 'settings', icon: Settings, label: 'Settings' },
        ].map(({ id, icon: Icon, label }) => (
          <button key={id} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => { setView(id); resetNavTimer() }}>
            <Icon size={22} /><span>{label}</span>
            {view === id && <span className="nav-dot" />}
          </button>
        ))}
      </nav>
      <input ref={fileInputRef} type="file" accept="audio/*" multiple hidden onChange={onFilesPicked} />
      {status && <div className="toast">{status}</div>}
    </div>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  )
}
