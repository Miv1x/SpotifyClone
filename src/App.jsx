import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react'
import { Home, Search, Library, Settings, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Volume2, VolumeX, Heart, Download, Music, FolderOpen, Scan, Moon, Sun, Sliders, Clock, Info, Trash2, Plus, ChevronRight, X, Upload, ListMusic, Sparkles } from 'lucide-react'

const FALLBACK_TRACKS = [
  { id: 'f1', title: 'Demo Track 1', artist: 'Local Artist', album: 'Demo Album', duration: 180, uri: null },
  { id: 'f2', title: 'Demo Track 2', artist: 'Local Artist', album: 'Demo Album', duration: 210, uri: null },
]

const GENRES = ['All', 'Pop', 'Hip-Hop', 'Rock', 'Electronic', 'Jazz', 'Classical', 'R&B', 'Latin']

const fmt = (s) => {
  if (!s || isNaN(s)) return '0:00'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${String(sec).padStart(2, '0')}`
}

// ---------- Animated Like Button ----------
const LikeButton = memo(function LikeButton({ liked, onClick }) {
  return (
    <button className={`icon-btn like ${liked ? 'liked' : ''}`} onClick={onClick} aria-label="like">
      <Heart size={20} fill={liked ? 'currentColor' : 'none'} />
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
  const [theme, setTheme] = useState('dark')
  const [sleepTimer, setSleepTimer] = useState(0)
  const [showEq, setShowEq] = useState(false)
  const [eq, setEq] = useState({ bass: 50, mid: 50, treble: 50 })
  const [queue, setQueue] = useState([])
  const [showQueue, setShowQueue] = useState(false)

  const audioRef = useRef(null)
  const timerRef = useRef(null)
  const statusTimer = useRef(null)
  const sleepRef = useRef(null)

  // ---------- Audio element setup ----------
  useEffect(() => {
    const audio = new Audio()
    audio.volume = volume
    audioRef.current = audio
    const onTime = () => setProgress(audio.currentTime)
    const onMeta = () => setDuration(audio.duration || 0)
    const onEnd = () => {
      if (repeat) { audio.currentTime = 0; audio.play() }
      else nextTrack()
    }
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('ended', onEnd)
    return () => {
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('ended', onEnd)
      audio.pause()
    }
  }, [])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = muted ? 0 : volume
  }, [volume, muted])

  // ---------- Playback control ----------
  const playTrack = useCallback((t) => {
    setCurrent(t)
    setProgress(0)
    const audio = audioRef.current
    if (audio) {
      if (t.uri) {
        audio.src = t.uri
        audio.play().catch(() => {})
        setPlaying(true)
      } else {
        // demo: simulate
        setPlaying(true)
      }
    }
  }, [])

  const togglePlay = useCallback(() => {
    const audio = audioRef.current
    if (playing) {
      audio?.pause()
      setPlaying(false)
    } else {
      if (audio?.src) audio.play().catch(() => {})
      setPlaying(true)
    }
  }, [playing])

  const nextTrack = useCallback(() => {
    const idx = tracks.findIndex(t => t.id === current.id)
    const next = shuffle
      ? tracks[Math.floor(Math.random() * tracks.length)]
      : tracks[(idx + 1) % tracks.length]
    if (next) playTrack(next)
  }, [tracks, current, shuffle, playTrack])

  const prevTrack = useCallback(() => {
    const idx = tracks.findIndex(t => t.id === current.id)
    const prev = tracks[(idx - 1 + tracks.length) % tracks.length]
    if (prev) playTrack(prev)
  }, [tracks, current, playTrack])

  const onSeek = useCallback((e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const pct = (e.clientX - r.left) / r.width
    const t = pct * (duration || current.duration || 1)
    if (audioRef.current?.src) audioRef.current.currentTime = t
    setProgress(t)
  }, [duration, current])

  const toggleLike = useCallback((id) => {
    setLiked(prev => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  }, [])

  const flash = useCallback((msg) => {
    setStatus(msg)
    if (statusTimer.current) clearTimeout(statusTimer.current)
    statusTimer.current = setTimeout(() => setStatus(null), 2200)
  }, [])

  // ---------- Local music scan ----------
  const scanLocal = useCallback(async () => {
    setScanning(true)
    setScanMsg('Scanning device…')
    try {
      // Try Capacitor native plugin
      const cap = window.Capacitor
      if (cap && cap.Plugins && cap.Plugins.MusicScanner) {
        const res = await cap.Plugins.MusicScanner.scan()
        const found = res?.tracks || []
        if (found.length) {
          setTracks(found)
          setCurrent(found[0])
          setScanMsg(`Found ${found.length} songs`)
          flash(`Found ${found.length} local songs`)
        } else {
          setScanMsg('No music found on device')
          flash('No local music found')
        }
      } else {
        // Web fallback: file picker
        setScanMsg('Native scan unavailable — use file picker')
        flash('Running in browser: use "Add files" button')
      }
    } catch (e) {
      setScanMsg('Scan failed: ' + (e?.message || e))
      flash('Scan failed')
    } finally {
      setScanning(false)
    }
  }, [flash])

  // ---------- File picker fallback ----------
  const fileInputRef = useRef(null)
  const onFilesPicked = useCallback((e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const newTracks = files.map((f, i) => ({
      id: 'local-' + i + '-' + f.name,
      title: f.name.replace(/\.[^/.]+$/, ''),
      artist: 'Local file',
      album: 'Device',
      duration: 0,
      uri: URL.createObjectURL(f),
    }))
    setTracks(prev => [...newTracks, ...prev.filter(t => !t.id.startsWith('local-'))])
    flash(`Added ${newTracks.length} file(s)`)
    if (current?.id?.startsWith('f')) playTrack(newTracks[0])
    e.target.value = ''
  }, [current, flash, playTrack])

  // ---------- Sleep timer ----------
  useEffect(() => {
    if (sleepTimer > 0) {
      if (sleepRef.current) clearTimeout(sleepRef.current)
      sleepRef.current = setTimeout(() => {
        if (audioRef.current) audioRef.current.pause()
        setPlaying(false)
        flash('Sleep timer: playback stopped')
        setSleepTimer(0)
      }, sleepTimer * 60 * 1000)
    }
    return () => { if (sleepRef.current) clearTimeout(sleepRef.current) }
  }, [sleepTimer, flash])

  // ---------- Filtered tracks ----------
  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    if (!q) return tracks
    return tracks.filter(t =>
      t.title.toLowerCase().includes(q) ||
      t.artist.toLowerCase().includes(q) ||
      (t.album || '').toLowerCase().includes(q)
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
        <span className="chip active">All songs ({tracks.length})</span>
        <span className="chip" onClick={() => flash('Liked songs')}>Liked ({liked.size})</span>
        <span className="chip" onClick={() => flash('Downloaded')}>Offline</span>
      </div>

      <div className="track-list">
        {tracks.map((t, i) => (
          <TrackRow key={t.id} t={t} idx={i} active={current?.id === t.id}
            onPlay={() => playTrack(t)} onLike={toggleLike} liked={liked.has(t.id)} />
        ))}
        {tracks.length === 0 && <div className="empty">No songs yet. Scan your device or add files.</div>}
      </div>

      <div className="info-card">
        <FolderOpen size={20} />
        <div>
          <div className="ic-title">Local music</div>
          <div className="ic-sub">All songs are read directly from your device. Nothing is uploaded.</div>
        </div>
      </div>
    </div>
  )

  const renderSettings = () => (
    <div className="view fade-in">
      <h1 className="page-title">Settings</h1>

      <div className="settings-group">
        <div className="settings-title">Music source</div>
        <button className="settings-row" onClick={scanLocal} disabled={scanning}>
          <Scan size={20} />
          <div className="sr-text">
            <div className="sr-title">{scanning ? 'Scanning…' : 'Scan device for music'}</div>
            <div className="sr-sub">{scanMsg || 'Reads songs from your phone storage'}</div>
          </div>
          <ChevronRight size={18} />
        </button>
        <button className="settings-row" onClick={() => fileInputRef.current?.click()}>
          <Upload size={20} />
          <div className="sr-text">
            <div className="sr-title">Add audio files</div>
            <div className="sr-sub">Pick files manually (works everywhere)</div>
          </div>
          <ChevronRight size={18} />
        </button>
        <button className="settings-row danger" onClick={() => { setTracks(FALLBACK_TRACKS); flash('Library reset') }}>
          <Trash2 size={20} />
          <div className="sr-text">
            <div className="sr-title">Reset library</div>
            <div className="sr-sub">Clear all scanned songs</div>
          </div>
        </button>
      </div>

      <div className="settings-group">
        <div className="settings-title">Appearance</div>
        <button className="settings-row" onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
          <div className="sr-text">
            <div className="sr-title">Theme</div>
            <div className="sr-sub">{theme === 'dark' ? 'Dark mode' : 'Light mode'}</div>
          </div>
          <div className="toggle">{theme === 'dark' ? 'On' : 'Off'}</div>
        </button>
        <button className="settings-row" onClick={() => setShowEq(s => !s)}>
          <Sliders size={20} />
          <div className="sr-text">
            <div className="sr-title">Equalizer</div>
            <div className="sr-sub">Bass / Mid / Treble</div>
          </div>
          <ChevronRight size={18} />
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
          </div>
        )}
      </div>

      <div className="settings-group">
        <div className="settings-title">Playback</div>
        <button className="settings-row" onClick={() => {
          const opts = [0, 15, 30, 45, 60]
          const i = opts.indexOf(sleepTimer)
          setSleepTimer(opts[(i + 1) % opts.length])
        }}>
          <Clock size={20} />
          <div className="sr-text">
            <div className="sr-title">Sleep timer</div>
            <div className="sr-sub">{sleepTimer ? `Stops in ${sleepTimer} min` : 'Off — tap to set'}</div>
          </div>
          <ChevronRight size={18} />
        </button>
        <button className="settings-row" onClick={() => setShuffle(s => !s)}>
          <Shuffle size={20} />
          <div className="sr-text">
            <div className="sr-title">Shuffle</div>
            <div className="sr-sub">{shuffle ? 'On' : 'Off'}</div>
          </div>
          <div className="toggle">{shuffle ? 'On' : 'Off'}</div>
        </button>
        <button className="settings-row" onClick={() => setRepeat(r => !r)}>
          <Repeat size={20} />
          <div className="sr-text">
            <div className="sr-title">Repeat</div>
            <div className="sr-sub">{repeat ? 'On' : 'Off'}</div>
          </div>
          <div className="toggle">{repeat ? 'On' : 'Off'}</div>
        </button>
      </div>

      <div className="settings-group">
        <div className="settings-title">About</div>
        <div className="settings-row static">
          <Info size={20} />
          <div className="sr-text">
            <div className="sr-title">SpotifyClone v0.2.0</div>
            <div className="sr-sub">Free music app · All premium features unlocked · No subscription</div>
          </div>
        </div>
      </div>
    </div>
  )

  const views = { home: renderHome, search: renderSearch, library: renderLibrary, settings: renderSettings }

  return (
    <div className={`app theme-${theme}`}>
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
              <div className="fill" style={{ width: `${((progress) / (duration || current?.duration || 1)) * 100}%` }} />
              <div className="knob" style={{ left: `${((progress) / (duration || current?.duration || 1)) * 100}%` }} />
            </div>
            <span>{fmt(duration || current?.duration)}</span>
          </div>
        </div>
        <div className="volume">
          <button className="ctl" onClick={() => setMuted(m => !m)}>
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <div className="bar" onClick={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setVolume((e.clientX - r.left) / r.width); setMuted(false)
          }}>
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
            <Icon size={22} />
            <span>{label}</span>
            {view === id && <span className="nav-dot" />}
          </button>
        ))}
      </nav>

      <input ref={fileInputRef} type="file" accept="audio/*" multiple hidden onChange={onFilesPicked} />

      {status && <div className="toast">{status}</div>}

      {showQueue && (
        <div className="queue-panel fade-in">
          <div className="qp-head">
            <span>Queue</span>
            <button onClick={() => setShowQueue(false)}><X size={18} /></button>
          </div>
          {queue.length === 0 && <div className="empty">Queue is empty.</div>}
        </div>
      )}
    </div>
  )
}
