import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react'
import { Home, Search, Library, Settings, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Volume2, VolumeX, Heart, Download, Music, FolderOpen, Scan, Moon, Sun, Sliders, Clock, Info, Trash2, Plus, ChevronRight, X, Upload, ListMusic, Sparkles, Palette, Type, Zap, Wifi, Cloud, HardDrive, Headphones, Bell } from 'lucide-react'
import { THEMES, ACCENTS, FONTS, FONT_SIZES } from './themes.js'

const FALLBACK_TRACKS = [
  { id: 'f1', title: 'Demo Track 1', artist: 'Local Artist', album: 'Demo Album', duration: 180, uri: null },
  { id: 'f2', title: 'Demo Track 2', artist: 'Local Artist', album: 'Demo Album', duration: 210, uri: null },
]

const GENRES = ['All', 'Pop', 'Hip-Hop', 'Rock', 'Electronic', 'Jazz', 'Classical', 'R&B', 'Latin']

const fmt = (s) => {
  if (!s || isNaN(s)) return '0:00'
  const m = Math.floor(s / 60); const sec = Math.floor(s % 60)
  return `${m}:${String(sec).padStart(2, '0')}`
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

export default function App() {
  // ---------- Core state ----------
  const [view, setView] = useState('home')
  const [query, setQuery] = useState('')
  const [tracks, setTracks] = useState(FALLBACK_TRACKS)
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState('')
  const [current, setCurrent] = useState(FALLBACK_TRACKS[0])
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [liked, setLiked] = useState(() => new Set())
  const [status, setStatus] = useState(null)

  // ---------- Theme / customization ----------
  const [themeKey, setThemeKey] = useState(() => localStorage.getItem('theme') || 'dark')
  const [accentKey, setAccentKey] = useState(() => localStorage.getItem('accent') || 'violet')
  const [fontKey, setFontKey] = useState(() => localStorage.getItem('font') || 'inter')
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('fontSize') || 'medium')
  const [downloadQuality, setDownloadQuality] = useState('high')

  // ---------- Features ----------
  const [sleepTimer, setSleepTimer] = useState(0)
  const [showEq, setShowEq] = useState(false)
  const [eq, setEq] = useState({ bass: 50, mid: 50, treble: 50 })
  const [offlineSongs, setOfflineSongs] = useState(() => {
    try { return JSON.parse(localStorage.getItem('offline') || '[]') } catch { return [] }
  })
  const [downloading, setDownloading] = useState(null)
  const [jamActive, setJamActive] = useState(false)
  const [jamCode, setJamCode] = useState('')
  const [bgPlayback, setBgPlayback] = useState(true)

  // ---------- Refs ----------
  const audioRef = useRef(null)
  const audioCtxRef = useRef(null)
  const eqFiltersRef = useRef(null)
  const sourceRef = useRef(null)
  const fileInputRef = useRef(null)
  const statusTimer = useRef(null)
  const sleepRef = useRef(null)

  const theme = THEMES[themeKey] || THEMES.dark
  const accent = ACCENTS[accentKey] || ACCENTS.violet
  const font = FONTS[fontKey] || FONTS.inter

  // ---------- Apply theme to CSS vars ----------
  useEffect(() => {
    const r = document.documentElement.style
    r.setProperty('--bg', theme.bg)
    r.setProperty('--bg-2', theme.bg2)
    r.setProperty('--bg-3', theme.bg3)
    r.setProperty('--bg-4', theme.bg4)
    r.setProperty('--surface', theme.surface)
    r.setProperty('--surface-2', theme.surface2)
    r.setProperty('--border', theme.border)
    r.setProperty('--text', theme.text)
    r.setProperty('--text-2', theme.text2)
    r.setProperty('--text-3', theme.text3)
    r.setProperty('--accent', accent.color)
    r.setProperty('--accent-glow', accent.glow)
    r.setProperty('--font-family', font.family)
    r.setProperty('--font-size-base', FONT_SIZES[fontSize] + 'px')
    document.body.style.fontFamily = font.family
    localStorage.setItem('theme', themeKey)
    localStorage.setItem('accent', accentKey)
    localStorage.setItem('font', fontKey)
    localStorage.setItem('fontSize', fontSize)
  }, [themeKey, accentKey, fontKey, fontSize, theme, accent, font])

  // Load font stylesheet
  useEffect(() => {
    if (font.url) {
      const id = 'font-' + fontKey
      if (!document.getElementById(id)) {
        const link = document.createElement('link')
        link.id = id; link.rel = 'stylesheet'; link.href = font.url
        document.head.appendChild(link)
      }
    }
  }, [fontKey, font])

  // ---------- Audio element + Web Audio EQ ----------
  useEffect(() => {
    const audio = new Audio()
    audio.volume = volume
    audio.crossOrigin = 'anonymous'
    audioRef.current = audio

    const onTime = () => setProgress(audio.currentTime)
    const onMeta = () => setDuration(audio.duration || 0)
    const onEnd = () => { repeat ? (audio.currentTime = 0, audio.play()) : nextTrack() }
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('ended', onEnd)

    // Media Session (lock screen controls)
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => { audio.play(); setPlaying(true) })
      navigator.mediaSession.setActionHandler('pause', () => { audio.pause(); setPlaying(false) })
      navigator.mediaSession.setActionHandler('previoustrack', prevTrack)
      navigator.mediaSession.setActionHandler('nexttrack', nextTrack)
    }

    return () => {
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('ended', onEnd)
      audio.pause()
    }
  }, [])

  useEffect(() => { if (audioRef.current) audioRef.current.volume = muted ? 0 : volume }, [volume, muted])

  // ---------- Web Audio equalizer wiring ----------
  const setupEq = useCallback(() => {
    if (audioCtxRef.current) return
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const src = ctx.createMediaElementSource(audioRef.current)
      const bass = ctx.createBiquadFilter(); bass.type = 'lowshelf'; bass.frequency.value = 320
      const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1000; mid.Q.value = 1
      const treble = ctx.createBiquadFilter(); treble.type = 'highshelf'; treble.frequency.value = 3200
      src.connect(bass); bass.connect(mid); mid.connect(treble); treble.connect(ctx.destination)
      audioCtxRef.current = ctx
      eqFiltersRef.current = { bass, mid, treble }
      sourceRef.current = src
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
      audio.src = t.uri
      setupEq()
      audio.play().catch(() => {})
      setPlaying(true)
      // Media session metadata
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t.title, artist: t.artist, album: t.album,
        })
      }
    } else {
      setPlaying(true)
    }
  }, [setupEq])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (playing) { audio?.pause(); setPlaying(false) }
    else { if (audio?.src) audio.play().catch(() => {}); setPlaying(true) }
  }, [playing])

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
  }, [duration, current])

  const toggleLike = useCallback((id) => {
    setLiked(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n })
  }, [])

  const flash = useCallback((msg) => {
    setStatus(msg)
    if (statusTimer.current) clearTimeout(statusTimer.current)
    statusTimer.current = setTimeout(() => setStatus(null), 2200)
  }, [])

  // ---------- Local scan ----------
  const scanLocal = useCallback(async () => {
    setScanning(true); setScanMsg('Scanning device…')
    try {
      const cap = window.Capacitor
      if (cap?.Plugins?.MusicScanner) {
        const res = await cap.Plugins.MusicScanner.scan()
        const found = res?.tracks || []
        if (found.length) {
          setTracks(found); setCurrent(found[0]); setScanMsg(`Found ${found.length} songs`)
          flash(`Found ${found.length} local songs`)
        } else { setScanMsg('No music found'); flash('No local music found') }
      } else {
        setScanMsg('Native scan unavailable (browser mode)')
        flash('Use "Add files" in browser mode')
      }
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
    setTracks(prev => [...newTracks, ...prev.filter(t => !String(t.id).startsWith('local-'))])
    flash(`Added ${newTracks.length} file(s)`)
    if (current?.id?.startsWith('f')) playTrack(newTracks[0])
    e.target.value = ''
  }, [current, flash, playTrack])

  // ---------- Offline download ----------
  const downloadTrack = useCallback(async (t) => {
    if (!t.uri) { flash('No audio source to download'); return }
    setDownloading(t.id)
    try {
      // Fetch the audio blob
      const res = await fetch(t.uri)
      const blob = await res.blob()
      // Try Capacitor Filesystem
      const cap = window.Capacitor
      if (cap?.Plugins?.Filesystem) {
        const reader = new FileReader()
        reader.onloadend = async () => {
          const base64 = reader.result.split(',')[1]
          await cap.Plugins.Filesystem.writeFile({
            path: `offline/${t.id}.mp3`,
            data: base64,
            directory: 'DATA',
            recursive: true,
          })
          setOfflineSongs(prev => {
            const n = [...prev.filter(x => x.id !== t.id), { ...t, offline: true }]
            localStorage.setItem('offline', JSON.stringify(n))
            return n
          })
          flash(`Downloaded: ${t.title}`)
        }
        reader.readAsDataURL(blob)
      } else {
        // Browser fallback: trigger download
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = `${t.title}.mp3`
        document.body.appendChild(a); a.click(); document.body.removeChild(a)
        URL.revokeObjectURL(url)
        setOfflineSongs(prev => {
          const n = [...prev.filter(x => x.id !== t.id), { ...t, offline: true }]
          localStorage.setItem('offline', JSON.stringify(n))
          return n
        })
        flash(`Downloaded: ${t.title}`)
      }
    } catch (e) { flash('Download failed') }
    finally { setDownloading(null) }
  }, [flash])

  // ---------- Sleep timer ----------
  useEffect(() => {
    if (sleepTimer > 0) {
      if (sleepRef.current) clearTimeout(sleepRef.current)
      sleepRef.current = setTimeout(() => {
        audioRef.current?.pause(); setPlaying(false)
        flash('Sleep timer: playback stopped'); setSleepTimer(0)
      }, sleepTimer * 60 * 1000)
    }
    return () => { if (sleepRef.current) clearTimeout(sleepRef.current) }
  }, [sleepTimer, flash])

  // ---------- Local Jam (scaffold) ----------
  const startJam = useCallback(() => {
    setJamActive(true)
    const code = Math.random().toString(36).substring(2, 8).toUpperCase()
    setJamCode(code)
    flash(`Jam session started! Code: ${code}`)
  }, [flash])
  const stopJam = useCallback(() => { setJamActive(false); setJamCode(''); flash('Jam session ended') }, [flash])

  // ---------- Spotify import (scaffold) ----------
  const importSpotify = useCallback(() => {
    flash('Spotify import: connect your Spotify account (OAuth) — coming soon')
  }, [flash])

  // ---------- Filtered ----------
  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    if (!q) return tracks
    return tracks.filter(t =>
      t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || (t.album || '').toLowerCase().includes(q)
    )
  }, [tracks, query])

  const likedCurrent = liked.has(current?.id)

  // ---------- Views ----------
  const renderHome = () => (
    <div className="view fade-in">
      <div className="hero">
        <div className="hero-glow" />
        <h1>Good evening</h1>
        <p>Your music, your device. No cloud, no subscription, no limits.</p>
        <div className="hero-chips">
          <span className="chip" onClick={() => setView('library')}><Music size={14} /> {tracks.length} songs</span>
          <span className="chip" onClick={scanLocal}><Scan size={14} /> Scan device</span>
          <span className="chip" onClick={() => fileInputRef.current?.click()}><Upload size={14} /> Add files</span>
          <span className="chip" onClick={startJam}><Wifi size={14} /> {jamActive ? 'Jam on' : 'Start Jam'}</span>
        </div>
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
          <TrackRow key={t.id} t={t} idx={i} active={current?.id === t.id}
            onPlay={() => playTrack(t)} onLike={toggleLike} liked={liked.has(t.id)} />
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
        {GENRES.map(g => (
          <span className="chip" key={g} onClick={() => setQuery(g === 'All' ? '' : g)}>{g}</span>
        ))}
      </div>
      <h2 className="section-title">Results · {filtered.length}</h2>
      <div className="track-list">
        {filtered.map((t, i) => (
          <TrackRow key={t.id} t={t} idx={i} active={current?.id === t.id}
            onPlay={() => playTrack(t)} onLike={toggleLike} liked={liked.has(t.id)} />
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
          <TrackRow key={t.id} t={t} idx={i} active={current?.id === t.id}
            onPlay={() => playTrack(t)} onLike={toggleLike} liked={liked.has(t.id)} />
        ))}
        {tracks.length === 0 && <div className="empty">No songs yet. Scan your device or add files.</div>}
      </div>
      {offlineSongs.length > 0 && (
        <>
          <h2 className="section-title"><HardDrive size={18} /> Offline downloads</h2>
          <div className="track-list">
            {offlineSongs.map((t, i) => (
              <TrackRow key={t.id} t={t} idx={i} active={current?.id === t.id}
                onPlay={() => playTrack(t)} onLike={toggleLike} liked={liked.has(t.id)} />
            ))}
          </div>
        </>
      )}
    </div>
  )

  const renderSettings = () => (
    <div className="view fade-in">
      <h1 className="page-title">Settings</h1>

      {/* Music source */}
      <div className="settings-group">
        <div className="settings-title">Music source</div>
        <button className="settings-row" onClick={scanLocal} disabled={scanning}>
          <Scan size={20} /><div className="sr-text"><div className="sr-title">{scanning ? 'Scanning…' : 'Scan device for music'}</div><div className="sr-sub">{scanMsg || 'Reads songs from phone storage (MediaStore)'}</div></div><ChevronRight size={18} />
        </button>
        <button className="settings-row" onClick={() => fileInputRef.current?.click()}>
          <Upload size={20} /><div className="sr-text"><div className="sr-title">Add audio files</div><div className="sr-sub">Pick files manually (works everywhere)</div></div><ChevronRight size={18} />
        </button>
        <button className="settings-row" onClick={importSpotify}>
          <Cloud size={20} /><div className="sr-text"><div className="sr-title">Import from Spotify</div><div className="sr-sub">Connect Spotify account (OAuth) — coming soon</div></div><ChevronRight size={18} />
        </button>
        <button className="settings-row danger" onClick={() => { setTracks(FALLBACK_TRACKS); flash('Library reset') }}>
          <Trash2 size={20} /><div className="sr-text"><div className="sr-title">Reset library</div><div className="sr-sub">Clear all scanned songs</div></div>
        </button>
      </div>

      {/* Themes */}
      <div className="settings-group">
        <div className="settings-title">Theme</div>
        <div className="theme-grid">
          {Object.entries(THEMES).map(([k, t]) => (
            <button key={k} className={`theme-chip ${themeKey === k ? 'active' : ''}`}
              style={{ background: t.bg, color: t.text, borderColor: themeKey === k ? accent.color : t.border }}
              onClick={() => setThemeKey(k)}>
              <span className="theme-dot" style={{ background: t.bg2 }} />
              {t.name}
            </button>
          ))}
        </div>
      </div>

      {/* Accent color */}
      <div className="settings-group">
        <div className="settings-title">Accent color</div>
        <div className="accent-row">
          {Object.entries(ACCENTS).map(([k, a]) => (
            <button key={k} className={`accent-dot ${accentKey === k ? 'active' : ''}`}
              style={{ background: a.color, boxShadow: accentKey === k ? `0 0 0 3px ${a.glow}` : 'none' }}
              onClick={() => setAccentKey(k)} title={a.name} />
          ))}
        </div>
      </div>

      {/* Font */}
      <div className="settings-group">
        <div className="settings-title">Font</div>
        <div className="font-row">
          {Object.entries(FONTS).map(([k, f]) => (
            <button key={k} className={`font-chip ${fontKey === k ? 'active' : ''}`}
              style={{ fontFamily: f.family }} onClick={() => setFontKey(k)}>
              {f.name}
            </button>
          ))}
        </div>
        <div className="settings-title" style={{ marginTop: 12 }}>Font size</div>
        <div className="font-row">
          {Object.entries(FONT_SIZES).map(([k, v]) => (
            <button key={k} className={`font-chip ${fontSize === k ? 'active' : ''}`}
              onClick={() => setFontSize(k)} style={{ fontSize: v - 2 }}>
              {k}
            </button>
          ))}
        </div>
      </div>

      {/* Equalizer */}
      <div className="settings-group">
        <div className="settings-title">Equalizer</div>
        <button className="settings-row" onClick={() => setShowEq(s => !s)}>
          <Sliders size={20} /><div className="sr-text"><div className="sr-title">Equalizer</div><div className="sr-sub">Bass / Mid / Treble (Web Audio)</div></div><ChevronRight size={18} style={{ transform: showEq ? 'rotate(90deg)' : 'none', transition: '0.2s' }} />
        </button>
        {showEq && (
          <div className="eq-panel fade-in">
            {['bass', 'mid', 'treble'].map(b => (
              <div className="eq-row" key={b}>
                <span>{b}</span>
                <input type="range" min="0" max="100" value={eq[b]}
                  onChange={e => setEq(prev => ({ ...prev, [b]: +e.target.value }))} />
                <span>{eq[b]}</span>
              </div>
            ))}
            <div className="eq-hint">Connect headphones for best results. EQ applies to played audio.</div>
          </div>
        )}
      </div>

      {/* Playback */}
      <div className="settings-group">
        <div className="settings-title">Playback</div>
        <button className="settings-row" onClick={() => {
          const opts = [0, 15, 30, 45, 60]; const i = opts.indexOf(sleepTimer)
          setSleepTimer(opts[(i + 1) % opts.length])
        }}>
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

      {/* Local Jam */}
      <div className="settings-group">
        <div className="settings-title">Local Jam</div>
        <button className="settings-row" onClick={jamActive ? stopJam : startJam}>
          <Wifi size={20} /><div className="sr-text"><div className="sr-title">{jamActive ? 'Stop Jam session' : 'Start Jam session'}</div><div className="sr-sub">{jamActive ? `Code: ${jamCode} — share with friends on same Wi-Fi` : 'Listen together on local network'}</div></div><div className="toggle">{jamActive ? 'On' : 'Off'}</div>
        </button>
        {jamActive && (
          <div className="info-card fade-in">
            <Wifi size={20} />
            <div>
              <div className="ic-title">Jam code: {jamCode}</div>
              <div className="ic-sub">Friends on the same Wi-Fi can join with this code. (WebRTC sync — scaffold)</div>
            </div>
          </div>
        )}
      </div>

      {/* About */}
      <div className="settings-group">
        <div className="settings-title">About</div>
        <div className="settings-row static">
          <Info size={20} /><div className="sr-text"><div className="sr-title">SpotifyClone v0.3.0</div><div className="sr-sub">Free music app · All premium features unlocked · No subscription · No cloud</div></div>
        </div>
        <div className="settings-row static">
          <Zap size={20} /><div className="sr-text"><div className="sr-title">Offline songs: {offlineSongs.length}</div><div className="sr-sub">Stored on device via Filesystem API</div></div>
        </div>
      </div>
    </div>
  )

  const views = { home: renderHome, search: renderSearch, library: renderLibrary, settings: renderSettings }

  return (
    <div className="app" style={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-base)' }}>
      <main className="main">
        {views[view]()}
      </main>

      {/* Player bar */}
      <footer className="player">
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
      </footer>

      {/* Bottom nav */}
      <nav className="bottom-nav">
        {[
          { id: 'home', icon: Home, label: 'Home' },
          { id: 'search', icon: Search, label: 'Search' },
          { id: 'library', icon: Library, label: 'Library' },
          { id: 'settings', icon: Settings, label: 'Settings' },
        ].map(({ id, icon: Icon, label }) => (
          <button key={id} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => setView(id)}>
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
