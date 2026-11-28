import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react'
import { Home, Search, Library, Plus, Heart, Download, Music, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Volume2, VolumeX } from 'lucide-react'

const TRACKS = [
  { id: 1, title: 'Blinding Lights', artist: 'The Weeknd', album: 'After Hours', duration: 200 },
  { id: 2, title: 'Levitating', artist: 'Dua Lipa', album: 'Future Nostalgia', duration: 203 },
  { id: 3, title: 'Save Your Tears', artist: 'The Weeknd', album: 'After Hours', duration: 215 },
  { id: 4, title: 'Good 4 U', artist: 'Olivia Rodrigo', album: 'SOUR', duration: 178 },
  { id: 5, title: 'Stay', artist: 'The Kid LAROI & Justin Bieber', album: 'F*CK LOVE 3', duration: 141 },
  { id: 6, title: 'Peaches', artist: 'Justin Bieber', album: 'Justice', duration: 198 },
  { id: 7, title: 'Montero', artist: 'Lil Nas X', album: 'MONTERO', duration: 137 },
  { id: 8, title: 'Kiss Me More', artist: 'Doja Cat ft. SZA', album: 'Planet Her', duration: 208 },
  { id: 9, title: 'drivers license', artist: 'Olivia Rodrigo', album: 'SOUR', duration: 242 },
  { id: 10, title: 'Heat Waves', artist: 'Glass Animals', album: 'Dreamland', duration: 238 },
  { id: 11, title: 'Industry Baby', artist: 'Lil Nas X ft. Jack Harlow', album: 'MONTERO', duration: 212 },
  { id: 12, title: 'Shivers', artist: 'Ed Sheeran', album: '= (Equals)', duration: 207 },
]

const PLAYLISTS = ['Liked Songs', 'Chill Vibes', 'Workout Mix', 'Road Trip', 'Focus Flow', 'Party Hits']
const GENRES = ['Pop','Hip-Hop','Rock','Electronic','Jazz','Classical','R&B','Latin']

const fmt = (s) => `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`

const TrackRow = memo(function TrackRow({ t, idx, active, onPlay }) {
  return (
    <div className={`track-row ${active ? 'active' : ''}`} onClick={onPlay}>
      <div className="idx">{idx + 1}</div>
      <div className="title">{t.title}</div>
      <div className="artist">{t.artist}</div>
      <div>{fmt(t.duration)}</div>
    </div>
  )
})

export default function App() {
  const [view, setView] = useState('home')
  const [query, setQuery] = useState('')
  const [current, setCurrent] = useState(TRACKS[0])
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [volume, setVolume] = useState(0.7)
  const [muted, setMuted] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [liked, setLiked] = useState(() => new Set([1, 3, 7]))
  const [status, setStatus] = useState(null)
  const timerRef = useRef(null)
  const statusTimer = useRef(null)

  useEffect(() => {
    if (playing) {
      timerRef.current = setInterval(() => {
        setProgress(p => {
          if (p >= current.duration) {
            nextTrackRef.current()
            return 0
          }
          return p + 1
        })
      }, 1000)
    } else if (timerRef.current) {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [playing, current])

  const nextTrackRef = useRef(null)
  const nextTrack = useCallback(() => {
    const idx = TRACKS.findIndex(t => t.id === current.id)
    const next = shuffle
      ? TRACKS[Math.floor(Math.random() * TRACKS.length)]
      : TRACKS[(idx + 1) % TRACKS.length]
    setCurrent(next)
    setProgress(0)
  }, [current, shuffle])
  nextTrackRef.current = nextTrack

  const prevTrack = useCallback(() => {
    const idx = TRACKS.findIndex(t => t.id === current.id)
    const prev = TRACKS[(idx - 1 + TRACKS.length) % TRACKS.length]
    setCurrent(prev)
    setProgress(0)
  }, [current])

  const playTrack = useCallback((t) => {
    setCurrent(t)
    setProgress(0)
    setPlaying(true)
  }, [])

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
    statusTimer.current = setTimeout(() => setStatus(null), 1800)
  }, [])

  const filtered = useMemo(() => {
    const q = query.toLowerCase()
    if (!q) return TRACKS
    return TRACKS.filter(t =>
      t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q)
    )
  }, [query])

  const togglePlay = useCallback(() => setPlaying(p => !p), [])
  const onSeek = useCallback((e) => {
    const r = e.currentTarget.getBoundingClientRect()
    const pct = (e.clientX - r.left) / r.width
    setProgress(Math.floor(pct * current.duration))
  }, [current])
  const onVolume = useCallback((e) => {
    const r = e.currentTarget.getBoundingClientRect()
    setVolume((e.clientX - r.left) / r.width)
    setMuted(false)
  }, [])

  const likedCurrent = liked.has(current.id)

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="logo">🎧 SpotifyClone <span className="badge">FREE</span></div>
        <nav className="nav">
          <button className={view === 'home' ? 'active' : ''} onClick={() => setView('home')}><Home size={20} /> Home</button>
          <button className={view === 'search' ? 'active' : ''} onClick={() => setView('search')}><Search size={20} /> Search</button>
          <button className={view === 'library' ? 'active' : ''} onClick={() => setView('library')}><Library size={20} /> Your Library</button>
        </nav>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: 'var(--text-3)', fontSize: 12 }}>
          <Plus size={16} /> Create Playlist
        </div>
        <div className="playlist-list">
          <h3>Playlists</h3>
          {PLAYLISTS.map(p => (
            <button key={p} onClick={() => flash(`Opened playlist: ${p}`)}>{p}</button>
          ))}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 'auto' }}>
          All premium features unlocked · No subscription
        </div>
      </aside>

      <main className="main">
        {view === 'home' && (
          <>
            <div className="hero">
              <h1>Good evening</h1>
              <p>Welcome back — every premium feature is free here. No subscription needed.</p>
            </div>
            <h2 className="section-title">Made for you</h2>
            <div className="track-grid">
              {TRACKS.slice(0, 6).map(t => (
                <div className="track-card" key={t.id} onClick={() => playTrack(t)}>
                  <div className="cover">🎵</div>
                  <div className="title">{t.title}</div>
                  <div className="artist">{t.artist}</div>
                </div>
              ))}
            </div>
            <h2 className="section-title">Recently played</h2>
            <div className="track-list">
              {TRACKS.map((t, i) => (
                <TrackRow key={t.id} t={t} idx={i} active={current.id === t.id} onPlay={() => playTrack(t)} />
              ))}
            </div>
          </>
        )}

        {view === 'search' && (
          <>
            <div className="search-bar">
              <Search size={18} color="var(--text-3)" />
              <input placeholder="What do you want to listen to?" value={query} onChange={e => setQuery(e.target.value)} />
            </div>
            <h2 className="section-title">Browse all</h2>
            <div style={{ marginBottom: 16 }}>
              {GENRES.map(g => (
                <span className="chip" key={g} onClick={() => flash(`Browsing ${g}`)}>{g}</span>
              ))}
            </div>
            <h2 className="section-title">Results</h2>
            <div className="track-list">
              {filtered.map((t, i) => (
                <TrackRow key={t.id} t={t} idx={i} active={current.id === t.id} onPlay={() => playTrack(t)} />
              ))}
              {filtered.length === 0 && <div style={{ color: 'var(--text-3)', padding: 16 }}>No results found.</div>}
            </div>
          </>
        )}

        {view === 'library' && (
          <>
            <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 16 }}>Your Library</h1>
            <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
              {['Playlists', 'Podcasts', 'Artists', 'Albums', 'Downloaded'].map(f => (
                <span className="chip" key={f} onClick={() => flash(`Filter: ${f}`)}>{f}</span>
              ))}
            </div>
            <div className="track-list">
              {TRACKS.filter(t => liked.has(t.id)).map((t, i) => (
                <TrackRow key={t.id} t={t} idx={i} active={current.id === t.id} onPlay={() => playTrack(t)} />
              ))}
              {liked.size === 0 && <div style={{ color: 'var(--text-3)', padding: 16 }}>No liked songs yet. Tap ♡ to like.</div>}
            </div>
            <h2 className="section-title">Offline downloads</h2>
            <div style={{ color: 'var(--text-2)', fontSize: 14, padding: 12, background: 'var(--bg-3)', borderRadius: 8 }}>
              📥 Downloaded songs available offline (premium feature — free here). Tap download icon on any track.
            </div>
          </>
        )}
      </main>

      <footer className="player">
        <div className="now">
          <div className="cover">🎵</div>
          <div className="meta">
            <div className="title">{current.title}</div>
            <div className="artist">{current.artist}</div>
          </div>
          <button style={{ background: 'transparent', border: 'none', color: likedCurrent ? 'var(--accent)' : 'var(--text-2)', cursor: 'pointer', fontSize: 18 }}
            onClick={() => toggleLike(current.id)}>
            {likedCurrent ? '♥' : '♡'}
          </button>
          <button style={{ background: 'transparent', border: 'none', color: 'var(--text-2)', cursor: 'pointer', fontSize: 16 }}
            onClick={() => flash('Downloaded for offline (free)')}>
            <Download size={16} />
          </button>
        </div>
        <div className="controls">
          <div className="buttons">
            <button onClick={() => setShuffle(s => !s)} style={{ color: shuffle ? 'var(--accent)' : 'var(--text-2)' }}><Shuffle size={16} /></button>
            <button onClick={prevTrack}><SkipBack size={18} /></button>
            <button className="play" onClick={togglePlay}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
            <button onClick={nextTrack}><SkipForward size={18} /></button>
            <button onClick={() => setRepeat(r => !r)} style={{ color: repeat ? 'var(--accent)' : 'var(--text-2)' }}><Repeat size={16} /></button>
          </div>
          <div className="progress">
            <span>{fmt(progress)}</span>
            <div className="bar" onClick={onSeek}>
              <div className="fill" style={{ width: `${(progress / current.duration) * 100}%` }} />
            </div>
            <span>{fmt(current.duration)}</span>
          </div>
        </div>
        <div className="volume">
          <button style={{ background: 'transparent', border: 'none', color: 'var(--text-2)', cursor: 'pointer' }} onClick={() => setMuted(m => !m)}>
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <div className="bar" onClick={onVolume}>
            <div className="fill" style={{ width: `${muted ? 0 : volume * 100}%` }} />
          </div>
        </div>
      </footer>

      {status && <div className="status">{status}</div>}
    </div>
  )
}
