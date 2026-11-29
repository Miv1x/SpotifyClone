import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react'
import { Home, Search, Library, Settings, Play, Pause, SkipBack, SkipForward, Shuffle, Repeat, Volume2, VolumeX, Heart, Download, Music, FolderOpen, Scan, Moon, Sun, Sliders, Clock, Info, Trash2, Plus, ChevronRight, X, Upload, ListMusic, Sparkles, Palette, Type, Zap, Wifi, Cloud, HardDrive, Headphones, Bell, User, Camera, QrCode, Users, Crown, Shield, LogOut, Copy, Check, Radio, Signal, Bluetooth, Share2, AlertTriangle, Pencil, Edit3 } from 'lucide-react'
import { THEMES, ACCENTS, FONTS, FONT_SIZES } from './themes.js'
import { JamSync } from './jamSync.js'
import { APP_VERSION, getAppVersion, checkForUpdate, downloadAndInstall, clearUpdateCache, getUpdateHistory } from './updateService.js'
import { idbSet, idbGet, idbRemove, safeSetItem, safeGetItem } from './storage.js'
import { usePlayer } from './hooks/usePlayer.js'
import { useLibrary } from './hooks/useLibrary.js'
import { useSettings } from './hooks/useSettings.js'
import { useJam } from './hooks/useJam.js'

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

const LANGUAGES = {
  en: { name: 'English', home: 'Home', search: 'Search', library: 'Library', settings: 'Settings', jam: 'Jam', goodMorning: 'Good morning', goodAfternoon: 'Good afternoon', goodEvening: 'Good evening', goodNight: 'Good night' },
  es: { name: 'Español', home: 'Inicio', search: 'Buscar', library: 'Biblioteca', settings: 'Ajustes', jam: 'Jam', goodMorning: 'Buenos días', goodAfternoon: 'Buenas tardes', goodEvening: 'Buenas noches', goodNight: 'Buenas noches' },
  fr: { name: 'Français', home: 'Accueil', search: 'Rechercher', library: 'Bibliothèque', settings: 'Paramètres', jam: 'Jam', goodMorning: 'Bonjour', goodAfternoon: 'Bon après-midi', goodEvening: 'Bonsoir', goodNight: 'Bonne nuit' },
  de: { name: 'Deutsch', home: 'Start', search: 'Suchen', library: 'Bibliothek', settings: 'Einstellungen', jam: 'Jam', goodMorning: 'Guten Morgen', goodAfternoon: 'Guten Tag', goodEvening: 'Guten Abend', goodNight: 'Gute Nacht' },
  ja: { name: '日本語', home: 'ホーム', search: '検索', library: 'ライブラリ', settings: '設定', jam: 'Jam', goodMorning: 'おはよう', goodAfternoon: 'こんにちは', goodEvening: 'こんばんは', goodNight: 'おやすみ' },
  ko: { name: '한국어', home: '홈', search: '검색', library: '라이브러리', settings: '설정', jam: 'Jam', goodMorning: '좋은 아침', goodAfternoon: '좋은 오후', goodEvening: '좋은 저녁', goodNight: '좋은 밤' },
  zh: { name: '中文', home: '首页', search: '搜索', library: '音乐库', settings: '设置', jam: 'Jam', goodMorning: '早上好', goodAfternoon: '下午好', goodEvening: '晚上好', goodNight: '晚安' },
  ru: { name: 'Русский', home: 'Главная', search: 'Поиск', library: 'Библиотека', settings: 'Настройки', jam: 'Jam', goodMorning: 'Доброе утро', goodAfternoon: 'Добрый день', goodEvening: 'Добрый вечер', goodNight: 'Спокойной ночи' },
  ar: { name: 'العربية', home: 'الرئيسية', search: 'بحث', library: 'المكتبة', settings: 'الإعدادات', jam: 'Jam', goodMorning: 'صباح الخير', goodAfternoon: 'مساء الخير', goodEvening: 'مساء الخير', goodNight: 'تصبح على خير' },
  hi: { name: 'हिन्दी', home: 'होम', search: 'खोज', library: 'लाइब्रेरी', settings: 'सेटिंग्स', jam: 'Jam', goodMorning: 'सुप्रभात', goodAfternoon: 'नमस्ते', goodEvening: 'शुभ संध्या', goodNight: 'शुभ रात्रि' },
}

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

  // Load tracks from IndexedDB on mount (backup)
  useEffect(() => {
    idbGet('tracks').then(t => {
      if (t && Array.isArray(t) && t.length > 0) {
        setTracks(prev => prev.length === 0 ? t : prev)
      }
    }).catch(() => {})
  }, [])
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
  const [accentKey, setAccentKey] = useState(() => localStorage.getItem('accent') || 'amber')
  const [customAccent, setCustomAccent] = useState(() => localStorage.getItem('customAccent') || '')
  const [fontKey, setFontKey] = useState(() => localStorage.getItem('font') || 'inter')
  const [fontSize, setFontSize] = useState(() => localStorage.getItem('fontSize') || 'medium')
  const [navStyle, setNavStyle] = useState(() => localStorage.getItem('navStyle') || 'default')
  const [navSize, setNavSize] = useState(() => localStorage.getItem('navSize') || 'medium')
  const [glassEffect, setGlassEffect] = useState(() => localStorage.getItem('glass') !== 'false')
  const [playerMinimized, setPlayerMinimized] = useState(false)
  const [bgType, setBgType] = useState(() => localStorage.getItem('bgType') || 'default')
  const [bgColor, setBgColor] = useState(() => localStorage.getItem('bgColor') || '')
  const [bgImage, setBgImage] = useState(() => localStorage.getItem('bgImage') || '')
  const [language, setLanguage] = useState(() => localStorage.getItem('language') || 'en')
  const [animEnabled, setAnimEnabled] = useState(() => localStorage.getItem('anim') !== 'false')
  const [versionClicks, setVersionClicks] = useState(0)
  const [showDebug, setShowDebug] = useState(false)

  // ---------- Profile ----------
  const [profile, setProfile] = useState(() => {
    try { return JSON.parse(safeGetItem('profile', '{"name":"You","photo":null,"bio":""}')) } catch { return { name: 'You', photo: null, bio: '' } }
  })
  // Account system
  const [account, setAccount] = useState(() => {
    try { return JSON.parse(safeGetItem('account', 'null')) } catch { return null }
  })
  // Auto-login on app start if account exists
  useEffect(() => {
    const savedAccount = safeGetItem('account', 'null')
    if (savedAccount && savedAccount !== 'null') {
      try {
        const acc = JSON.parse(savedAccount)
        if (acc?.user?.id) {
          setAccount(acc)
          // Fetch fresh profile from Supabase
          import('./supabase.js').then(async (supabase) => {
            try {
              const profile = await supabase.getProfile(acc.user.id)
              if (profile) {
                setProfile({ name: profile.display_name || profile.username, photo: profile.avatar_url, bio: profile.bio || '' })
                setAccount(prev => ({ ...prev, profile }))
                safeSetItem('account', JSON.stringify({ ...acc, profile }))
              }
            } catch (e) { /* use cached */ }
          })
        }
      } catch (e) { /* ignore */ }
    }
  }, [])
  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState('login') // 'login' | 'signup'
  const [authEmail, setAuthEmail] = useState('')
  const [authPass, setAuthPass] = useState('')
  const [authPass2, setAuthPass2] = useState('')
  const [authName, setAuthName] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmNewPassword, setConfirmNewPassword] = useState('')
  const [confirmDialog, setConfirmDialog] = useState(null) // { title, message, confirmText, onConfirm, countdown }
  const [changePasswordMode, setChangePasswordMode] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPass, setNewPass] = useState('')
  const [confirmPass, setConfirmPass] = useState('')
  const [confirmInput, setConfirmInput] = useState('')
  const [countdown, setCountdown] = useState(0)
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
  const [updateHistory, setUpdateHistory] = useState([])
  const [showHistory, setShowHistory] = useState(false)
  const [appVersion, setAppVersion] = useState(APP_VERSION)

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
  const nextTrackRef = useRef(null)
  const prevTrackRef = useRef(null)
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

  // ---------- Save playback position on close ----------
  useEffect(() => {
    const savePosition = () => {
      if (current) {
        safeSetItem('lastTrack', current.id)
        safeSetItem('lastPosition', String(progress))
      }
    }
    window.addEventListener('beforeunload', savePosition)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) savePosition()
    })
    return () => {
      window.removeEventListener('beforeunload', savePosition)
    }
  }, [current, progress])

  // ---------- Restore playback position on load ----------
  useEffect(() => {
    const lastTrackId = safeGetItem('lastTrack')
    const lastPos = parseFloat(safeGetItem('lastPosition', '0'))
    if (lastTrackId && tracks.length > 0) {
      const t = tracks.find(x => x.id === lastTrackId)
      if (t) {
        setCurrent(t)
        setProgress(lastPos)
        if (audioRef.current && t.uri) {
          audioRef.current.src = t.uri
          audioRef.current.currentTime = lastPos
        }
      }
    }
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
    localStorage.setItem('bgType', bgType); localStorage.setItem('bgColor', bgColor)
    localStorage.setItem('bgImage', bgImage); localStorage.setItem('language', language)
    localStorage.setItem('anim', animEnabled)
    document.documentElement.classList.toggle('glass-on', glassEffect)
    document.documentElement.classList.toggle('anim-on', animEnabled)
    // Apply background
    const app = document.querySelector('.app')
    if (app) {
      if (bgType === 'solid' && bgColor) {
        app.style.background = bgColor
      } else if (bgType === 'iridescent') {
        app.style.background = 'linear-gradient(135deg, #ff006e, #8338ec, #3a86ff, #06d6a0, #ffbe0b)'
        app.style.backgroundSize = '400% 400%'
        app.style.animation = 'gradientShift 8s ease infinite'
      } else if (bgType === 'image' && bgImage) {
        app.style.background = `url(${bgImage}) center/cover no-repeat`
      } else {
        app.style.background = ''
        app.style.animation = ''
      }
    }
  }, [themeKey, accentKey, customAccent, fontKey, fontSize, navStyle, navSize, glassEffect, bgType, bgColor, bgImage, language, animEnabled, theme, accent, font])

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

  // ---------- Set refs for cross-referenced callbacks ----------
  useEffect(() => {
    playTrackRef.current = playTrack
    startOnlineJamRef.current = startOnlineJam
    joinOnlineJamRef.current = joinOnlineJam
  }, [])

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

  // ---------- Fetch actual app version on mount ----------
  useEffect(() => {
    getAppVersion().then(v => setAppVersion(v)).catch(() => {})
    getUpdateHistory().then(h => setUpdateHistory(h)).catch(() => {})
  }, [])

  // ---------- Deep link handler (email confirmation, password reset) ----------
  useEffect(() => {
    const cap = window.Capacitor
    if (cap?.Plugins?.App) {
      cap.Plugins.App.addListener('appUrlOpen', async (data) => {
        const url = data?.url || ''
        const hashPart = url.includes('#') ? url.split('#')[1] : ''
        const queryPart = url.includes('?') ? url.split('?')[1] : ''
        const params = new URLSearchParams(hashPart || queryPart)
        const accessToken = params.get('access_token')
        const refreshToken = params.get('refresh_token')
        const type = params.get('type')
        const isRecovery = type === 'recovery' || url.includes('type=recovery') || url.includes('reset-password')
        const isSignup = type === 'signup' || url.includes('type=signup') || url.includes('type=email') || url.includes('confirm')

        if (accessToken || url.includes('oryn://')) {
          if (accessToken) {
            try {
              const supabase = await import('./supabase.js')
              const client = supabase.getSupabase()
              if (client) {
                await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken })
                const session = await supabase.getSession()
                if (session?.user) {
                  const profile = await supabase.getProfile(session.user.id)
                  setAccount({ user: session.user, session, profile })
                  safeSetItem('account', JSON.stringify({ user: session.user, session, profile }))
                  if (profile) saveProfile({ name: profile.display_name || profile.username, photo: profile.avatar_url })
                  if (isRecovery) {
                    setShowResetPassword(true)
                    flash('Enter your new password')
                  } else {
                    flash('Email confirmed! Welcome ' + (profile?.display_name || profile?.username))
                  }
                }
              }
            } catch (e) {
              flash('Auth callback failed: ' + (e?.message || ''))
              if (isRecovery) setShowResetPassword(true)
            }
          } else if (isRecovery) {
            setShowResetPassword(true)
            flash('Enter your new password')
          }
        }
      })
    }
  }, [])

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
    const onEnd = () => {
      if (repeat) { audio.currentTime = 0; audio.play().catch(() => {}) }
      else { nextTrackRef.current?.() }
    }
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('ended', onEnd)
    audio.addEventListener('error', (e) => { console.warn('Audio error', e); flash('Playback error') })
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => { audio.play(); setPlaying(true) })
      navigator.mediaSession.setActionHandler('pause', () => { audio.pause(); setPlaying(false) })
      navigator.mediaSession.setActionHandler('previoustrack', () => prevTrackRef.current?.())
      navigator.mediaSession.setActionHandler('nexttrack', () => nextTrackRef.current?.())
    }
    return () => {
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('ended', onEnd)
      audio.pause()
    }
  }, [])

  // (refs updated after function definitions below)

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

  // Update refs after functions are defined (avoids TDZ)
  nextTrackRef.current = nextTrack
  prevTrackRef.current = prevTrack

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

  // ---------- Account system ----------
  // Backend URL - user's Debian server (behind CGNAT, use Cloudflare Tunnel)
  const API_URL = safeGetItem('apiUrl', '')

  const doLogin = useCallback(async () => {
    if (!authEmail || !authPass) { setAuthError('Email and password required'); return }
    setAuthLoading(true); setAuthError('')
    try {
      // Clear ALL old data first
      setAccount(null)
      setProfile({ name: 'You', photo: null, bio: '' })
      setTracks([])
      setLiked(new Set())
      safeSetItem('account', 'null')
      safeSetItem('profile', JSON.stringify({ name: 'You', photo: null, bio: '' }))
      idbRemove('profilePhoto').catch(() => {})

      const supabase = await import('./supabase.js')
      const data = await supabase.signIn(authEmail, authPass)
      const profile = await supabase.getProfile(data.user.id)
      // Set new account data
      const newProfile = { name: profile?.display_name || profile?.username || 'You', photo: profile?.avatar_url || null, bio: profile?.bio || '' }
      setAccount({ ...data, profile })
      setProfile(newProfile)
      safeSetItem('account', JSON.stringify({ ...data, profile }))
      safeSetItem('profile', JSON.stringify({ name: newProfile.name, photo: null, bio: newProfile.bio }))
      if (profile?.avatar_url) {
        idbSet('profilePhoto', profile.avatar_url).catch(() => {})
      }
      setShowAuth(false)
      flash('Logged in as ' + (profile?.display_name || profile?.username || authEmail))
    } catch (e) {
      setAuthError(e?.message || 'Login failed')
    } finally { setAuthLoading(false) }
  }, [authEmail, authPass, flash])

  const doSignup = useCallback(async () => {
    if (!authEmail || !authPass || !authName) { setAuthError('All fields required'); return }
    if (!/^[a-zA-Z0-9]+$/.test(authEmail)) { setAuthError('Username: letters and numbers only'); return }
    if (authPass.length < 8) { setAuthError('Password must be at least 8 characters'); return }
    if (!/[A-Z]/.test(authPass)) { setAuthError('Password needs an uppercase letter'); return }
    if (!/[a-z]/.test(authPass)) { setAuthError('Password needs a lowercase letter'); return }
    if (!/[0-9]/.test(authPass)) { setAuthError('Password needs a number'); return }
    if (authPass !== authPass2) { setAuthError('Passwords do not match'); return }
    setAuthLoading(true); setAuthError('')
    try {
      // Clear old data first
      setAccount(null)
      setProfile({ name: 'You', photo: null, bio: '' })
      setTracks([])
      setLiked(new Set())
      safeSetItem('account', 'null')
      safeSetItem('profile', JSON.stringify({ name: 'You', photo: null, bio: '' }))
      idbRemove('profilePhoto').catch(() => {})

      const supabase = await import('./supabase.js')
      const data = await supabase.signUp(authName, authPass, authEmail, authEmail)
      // Wait for trigger to create profile
      await new Promise(r => setTimeout(r, 1500))
      const profile = await supabase.getProfile(data.user.id)
      // Clear old data
      setTracks([])
      setLiked(new Set())
      // Set new account
      setAccount({ ...data, profile })
      safeSetItem('account', JSON.stringify({ ...data, profile }))
      if (profile) {
        setProfile({ name: profile.display_name || profile.username || 'You', photo: profile.avatar_url, bio: profile.bio || '' })
        safeSetItem('profile', JSON.stringify({ name: profile.display_name || profile.username || 'You', photo: null, bio: profile.bio || '' }))
        if (profile.avatar_url) {
          idbSet('profilePhoto', profile.avatar_url).catch(() => {})
        }
      }
      setShowAuth(false)
      flash('Account created! Welcome ' + authEmail)
    } catch (e) {
      setAuthError(e?.message || 'Signup failed')
    } finally { setAuthLoading(false) }
  }, [authEmail, authPass, authPass2, authName, flash])

  const doLogout = useCallback(() => {
    if (!window.confirm('Are you sure you want to log out?')) return
    setAccount(null)
    safeSetItem('account', 'null')
    // Clear profile data but KEEP tracks and liked (they're local, not account-specific)
    setProfile({ name: 'You', photo: null, bio: '' })
    safeSetItem('profile', JSON.stringify({ name: 'You', photo: null, bio: '' }))
    idbRemove('profilePhoto').catch(() => {})
    flash('Logged out successfully')
  }, [flash])

  const onPhotoPicked = useCallback(async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    // Resize image
    const reader = new FileReader()
    reader.onload = async () => {
      const img = new Image()
      img.onload = async () => {
        const canvas = document.createElement('canvas')
        const maxSize = 256
        let w = img.width, h = img.height
        if (w > h) { h = Math.round(h * maxSize / w); w = maxSize }
        else { w = Math.round(w * maxSize / h); h = maxSize }
        canvas.width = w; canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        const resized = canvas.toDataURL('image/jpeg', 0.7)
        // Save locally
        saveProfile({ photo: resized })
        // Upload to Supabase if logged in
        if (account?.user?.id) {
          try {
            const supabase = await import('./supabase.js')
            // Convert data URL to blob
            const res = await fetch(resized)
            const blob = await res.blob()
            const file = new File([blob], 'avatar.jpg', { type: 'image/jpeg' })
            const url = await supabase.uploadAvatar(account.user.id, file)
            if (url) {
              saveProfile({ photo: url })
              flash('Profile picture updated!')
            }
          } catch (err) {
            console.error('Avatar upload error:', err)
            const msg = err?.message || 'unknown error'
            if (msg.includes('row-level security') || msg.includes('RLS') || msg.includes('policy')) {
              flash('Storage permission denied. Run FIX_ALL_RLS.sql in Supabase.')
            } else if (msg.includes('not found') || msg.includes('Bucket')) {
              flash('Create "avatars" bucket in Supabase Storage first.')
            } else if (msg.includes('Not authenticated')) {
              flash('Please sign in first, then upload photo.')
            } else {
              flash('Upload failed: ' + msg + '. Saved locally.')
            }
          }
        } else {
          flash('Profile picture saved locally')
        }
      }
      img.src = reader.result
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }, [saveProfile, account, flash])

  // ---------- Local scan ----------
  const scanLocal = useCallback(async () => {
    setScanning(true); setScanMsg('Scanning device…')
    try {
      const cap = window.Capacitor
      if (!cap) {
        setScanMsg('Not running on Android'); flash('Use "Add files" in browser mode')
        return
      }
      if (!cap.Plugins?.MusicScanner) {
        setScanMsg('MusicScanner plugin not found'); flash('Plugin not registered. Rebuild APK.')
        return
      }
      const res = await cap.Plugins.MusicScanner.scan()
      const found = res?.tracks || []
      if (found.length) {
        setTracks(found)
        if (!current) setCurrent(found[0])
        setScanMsg(`Found ${found.length} songs`)
        flash(`Found ${found.length} local songs`)
      } else {
        setScanMsg('No music found on device')
        flash('No music found. Make sure you have audio files in Music/Download folders.')
      }
    } catch (e) {
      const msg = e?.message || String(e)
      setScanMsg('Scan failed: ' + msg)
      flash('Scan failed: ' + msg)
      console.error('Scan error:', e)
    } finally { setScanning(false) }
  }, [flash, current])

  // ---------- File picker ----------
  const playTrackRef = useRef(null)
  const onFilesPicked = useCallback((e) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    const newTracks = files.map((f, i) => ({
      id: 'local-' + Date.now() + '-' + i,
      title: f.name.replace(/\.[^/.]+$/, ''),
      artist: 'Local file', album: 'Device', duration: 0,
      uri: URL.createObjectURL(f), file: f,
    }))
    newTracks.forEach(t => {
      const audio = new Audio(t.uri)
      audio.addEventListener('loadedmetadata', () => {
        setTracks(prev => prev.map(x => x.id === t.id ? { ...x, duration: Math.floor(audio.duration || 0) } : x))
      })
    })
    setTracks(prev => [...newTracks, ...prev.filter(t => !String(t.id).startsWith('local-'))])
    flash(`Added ${newTracks.length} file(s)`)
    if ((!current || String(current?.id || '').startsWith('f')) && newTracks[0] && playTrackRef.current) playTrackRef.current(newTracks[0])
    e.target.value = ''
  }, [current, flash])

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
  const startOnlineJamRef = useRef(null)
  const joinOnlineJamRef = useRef(null)
  const startJam = useCallback((type) => {
    setJamType(type); setJamMode('create')
    const code = generateCode(); setJamCode(code)
    setJamRole('leader')
    setJamParticipants([{ id: 'me', name: profile.name, photo: profile.photo, role: 'leader' }])
    setJamConnected(false)
    flash(`Jam created! Code: ${code}`)
    if (type === 'online') {
      setTimeout(() => { if (startOnlineJamRef.current) startOnlineJamRef.current(code) }, 200)
    }
  }, [profile, flash])
  const joinJam = useCallback(() => {
    if (!jamInput.trim()) { flash('Enter a jam code'); return }
    const code = jamInput.toUpperCase()
    setJamCode(code); setJamMode('lobby')
    setJamRole('member')
    setJamParticipants([
      { id: 'me', name: profile.name, photo: profile.photo, role: 'member' },
    ])
    setJamConnected(false)
    flash(`Joining jam: ${code}…`)
    // Actually connect
    if (jamType === 'online') {
      joinOnlineJam(code)
    } else {
      // Offline: scan for nearby devices via WiFi Direct
      const cap = window.Capacitor
      if (cap?.Plugins?.WifiDirect) {
        cap.Plugins.WifiDirect.discoverPeers().then(res => {
          if (res.count > 0) {
            flash(`Found ${res.count} devices. Connecting…`)
          } else {
            flash('No nearby devices found. Make sure the host is nearby with WiFi on.')
          }
        }).catch(e => flash('Scan failed: ' + (e?.message || '')))
      } else {
        flash('WiFi Direct not available. Use two browser tabs to test.')
      }
    }
  }, [jamInput, profile, flash, jamType])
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
        flash('Permission denied. Go to Settings > Apps > Oryn > Permissions')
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
    // Host uses a fixed peer ID based on the jam code
    const peerId = 'jam-host-' + code
    const peer = new window.Peer(peerId)
    peerRef.current = peer

    peer.on('open', (id) => {
      flash('Online jam ready! Share code: ' + code)
      setJamConnected(true)
    })

    peer.on('connection', (conn) => {
      connectionsRef.current.push(conn)
      conn.on('data', (data) => {
        handleOnlineJamMessage(data)
      })
      conn.on('close', () => {
        connectionsRef.current = connectionsRef.current.filter(c => c !== conn)
        if (connectionsRef.current.length === 0) setJamConnected(false)
      })
      conn.on('open', () => {
        flash('Peer connected!')
      })
    })

    peer.on('error', (err) => {
      if (err.type === 'unavailable-id') {
        const peer2 = new window.Peer()
        peerRef.current = peer2
        peer2.on('open', () => {
          const conn = peer2.connect('jam-host-' + code)
          connectionsRef.current.push(conn)
          conn.on('open', () => { setJamConnected(true); flash('Connected as co-host') })
          conn.on('data', (data) => handleOnlineJamMessage(data))
        })
      } else {
        flash('Peer error: ' + err.type)
      }
    })
  }, [flash])

  const joinOnlineJam = useCallback((code) => {
    if (!window.Peer) {
      flash('PeerJS not loaded. Check internet connection.')
      return
    }
    const peer = new window.Peer()
    peerRef.current = peer

    peer.on('open', (id) => {
      // Connect to the host's peer ID
      const conn = peer.connect('jam-host-' + code)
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
      conn.on('error', (err) => {
        flash('Connection error: ' + err)
      })
    })

    peer.on('error', (err) => {
      flash('Peer error: ' + err.type)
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
  // (startJamWithPeer removed - was unused and caused potential TDZ issues)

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
        <Avatar profile={profile} size={36} onClick={() => setView('profile')} />
      </div>
      <div className="hero-chips" style={{ marginBottom: 16 }}>
        <span className="chip" onClick={() => setView('search')}><Search size={14} /> Search</span>
        <span className="chip" onClick={() => setView('library')}><Library size={14} /> Library</span>
        <span className="chip" onClick={scanLocal}><Scan size={14} /> Scan</span>
        <span className="chip" onClick={() => fileInputRef.current?.click()}><Upload size={14} /> Add files</span>
      </div>
      <h2 className="section-title">Your music</h2>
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
              {jamConnected ? 'Connected & Synced' : (jamType === 'offline' ? 'Waiting for nearby devices…' : 'Waiting for peer to join…')}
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
      {/* Account */}
      <div className="settings-group">
        <div className="settings-title">Account</div>
        {account ? (
          <>
            <div className="settings-row static">
              <User size={20} /><div className="sr-text"><div className="sr-title">Logged in as @{account?.profile?.username || account?.user?.email?.split('@')[0] || 'user'}</div><div className="sr-sub">{account?.user?.email || ''}</div></div>
            </div>
            <div className="settings-row static">
              <Info size={20} /><div className="sr-text"><div className="sr-title">Email confirmed</div><div className="sr-sub">{account?.user?.email_confirmed_at ? 'Yes - ' + new Date(account.user.email_confirmed_at).toLocaleDateString() : 'No - check your email'}</div></div>
            </div>
            <button className="settings-row" onClick={() => setChangePasswordMode(true)}>
              <Sliders size={20} /><div className="sr-text"><div className="sr-title">Change password</div><div className="sr-sub">Update your password</div></div><ChevronRight size={18} />
            </button>
            {changePasswordMode && (
              <div className="settings-group" style={{ marginTop: 8 }}>
                <input className="profile-input" type="password" placeholder="Current password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} />
                <input className="profile-input" type="password" placeholder="New password (min 8 chars)" value={newPass} onChange={e => setNewPass(e.target.value)} />
                <input className="profile-input" type="password" placeholder="Confirm new password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)} />
                <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                  <button className="btn-primary small" onClick={async () => {
                    if (newPass.length < 8) { flash('Password must be at least 8 characters'); return }
                    if (!/[A-Z]/.test(newPass)) { flash('Needs uppercase letter'); return }
                    if (!/[a-z]/.test(newPass)) { flash('Needs lowercase letter'); return }
                    if (!/[0-9]/.test(newPass)) { flash('Needs a number'); return }
                    if (newPass !== confirmPass) { flash('Passwords do not match'); return }
                    try {
                      const supabase = await import('./supabase.js')
                      const client = supabase.getSupabase()
                      if (client) {
                        const { error } = await client.auth.updateUser({ password: newPass })
                        if (error) throw error
                        flash('Password updated successfully!')
                        setChangePasswordMode(false)
                        setCurrentPassword(''); setNewPass(''); setConfirmPass('')
                      }
                    } catch (e) { flash(e?.message || 'Failed to update password') }
                  }}>Update password</button>
                  <button className="btn-ghost" onClick={() => { setChangePasswordMode(false); setCurrentPassword(''); setNewPass(''); setConfirmPass('') }}>Cancel</button>
                </div>
              </div>
            )}
            <button className="settings-row danger" onClick={() => {
              setConfirmDialog({
                title: 'Log out',
                message: 'Are you sure you want to sign out? Your local data will be cleared.',
                confirmText: 'LOG OUT',
                onConfirm: () => { doLogout(); setConfirmDialog(null) },
              })
            }}>
              <LogOut size={20} /><div className="sr-text"><div className="sr-title">Log out</div><div className="sr-sub">Sign out of your account</div></div>
            </button>
            <button className="settings-row danger" onClick={() => {
              setConfirmDialog({
                title: 'Delete Account',
                message: 'This will permanently delete your account, profile, and all data. This cannot be undone.',
                confirmText: 'DELETE ACCOUNT',
                countdown: 5,
                onConfirm: async () => {
                  try {
                    const supabase = await import('./supabase.js')
                    const client = supabase.getSupabase()
                    if (client && account?.user?.id) {
                      await client.from('profiles').delete().eq('id', account.user.id)
                      await client.auth.signOut()
                    }
                  } catch (e) { /* ignore */ }
                  setAccount(null)
                  safeSetItem('account', 'null')
                  setProfile({ name: 'You', photo: null, bio: '' })
                  setTracks([])
                  setLiked(new Set())
                  setConfirmDialog(null)
                  flash('Account deleted')
                },
              })
            }}>
              <Trash2 size={20} /><div className="sr-text"><div className="sr-title">Delete account</div><div className="sr-sub">Permanently delete your account and data</div></div>
            </button>
          </>
        ) : (
          <button className="settings-row" onClick={() => { setShowAuth(true); setAuthMode('login') }}>
            <User size={20} /><div className="sr-text"><div className="sr-title">Sign in / Create account</div><div className="sr-sub">Sync profile across devices</div></div><ChevronRight size={18} />
          </button>
        )}
      </div>
      {/* Profile editing moved to Profile tab */}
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
        <div className="settings-title" style={{ marginTop: 12, fontSize: 11 }}>Background</div>
        <div className="font-row">
          {[
            { key: 'default', label: 'Default' },
            { key: 'solid', label: 'Solid color' },
            { key: 'iridescent', label: 'Iridescent' },
            { key: 'image', label: 'Custom image' },
          ].map(({ key, label }) => (
            <button key={key} className={`font-chip ${bgType === key ? 'active' : ''}`}
              onClick={() => setBgType(key)}>{label}</button>
          ))}
        </div>
        {bgType === 'solid' && (
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 12 }}>
            <input type="color" value={bgColor || '#0a0a12'} onChange={e => setBgColor(e.target.value)}
              style={{ width: 40, height: 40, border: 'none', borderRadius: 8, cursor: 'pointer' }} />
            <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Pick a background color</span>
          </div>
        )}
        {bgType === 'image' && (
          <div style={{ marginTop: 8 }}>
            <button className="settings-row" onClick={() => {
              const input = document.createElement('input')
              input.type = 'file'; input.accept = 'image/*'
              input.onchange = (e) => {
                const file = e.target.files?.[0]
                if (!file) return
                const reader = new FileReader()
                reader.onload = () => setBgImage(reader.result)
                reader.readAsDataURL(file)
              }
              input.click()
            }}>
              <Upload size={20} /><div className="sr-text"><div className="sr-title">Choose image</div><div className="sr-sub">Set a custom background image</div></div><ChevronRight size={18} />
            </button>
            {bgImage && <button className="settings-row danger" onClick={() => setBgImage('')}><Trash2 size={20} /><div className="sr-text"><div className="sr-title">Remove image</div></div></button>}
          </div>
        )}
        <div className="settings-title" style={{ marginTop: 12, fontSize: 11 }}>Animations</div>
        <button className="settings-row" onClick={() => setAnimEnabled(a => !a)}>
          <Sliders size={20} /><div className="sr-text"><div className="sr-title">Animations</div><div className="sr-sub">{animEnabled ? 'On — smooth transitions' : 'Off — reduced motion'}</div></div><div className="toggle">{animEnabled ? 'On' : 'Off'}</div>
        </button>
        <div className="settings-title" style={{ marginTop: 12, fontSize: 11 }}>Language</div>
        <select value={language} onChange={e => setLanguage(e.target.value)}
          style={{ width: '100%', background: 'var(--surface-2)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 8, padding: '10px 12px', fontSize: 14 }}>
          {Object.entries(LANGUAGES).map(([k, v]) => (
            <option key={k} value={k}>{v.name}</option>
          ))}
        </select>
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
          <Download size={20} /><div className="sr-text"><div className="sr-title">{checkingUpdate ? 'Checking…' : 'Check for updates'}</div><div className="sr-sub">Current version: v{appVersion} · GitHub releases</div></div><ChevronRight size={18} />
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
        <button className="settings-row" onClick={() => setShowHistory(s => !s)}>
          <Info size={20} /><div className="sr-text"><div className="sr-title">Update history ({updateHistory.length})</div><div className="sr-sub">Tap to see all versions</div></div><ChevronRight size={18} style={{ transform: showHistory ? 'rotate(90deg)' : 'none', transition: '0.2s' }} />
        </button>
        {showHistory && updateHistory.map((r, i) => (
          <div key={r.version} className="info-card fade-in" style={{ marginTop: 4 }}>
            <div style={{ flex: 1 }}>
              <div className="ic-title">v{r.version} {r.version === APP_VERSION ? '(current)' : ''}</div>
              <div className="ic-sub">{new Date(r.date).toLocaleDateString()} · {r.notes?.slice(0, 80) || 'No notes'}</div>
            </div>
            {r.apkUrl && r.version !== APP_VERSION && (
              <button className="btn-small" onClick={() => downloadAndInstall(r.apkUrl).then(() => flash('Downloading…')).catch(() => flash('Failed'))}>Install</button>
            )}
          </div>
        ))}
      </div>
      {/* About */}
      <div className="settings-group">
        <div className="settings-title">About</div>
        <div className="settings-row static" onClick={() => {
          setVersionClicks(c => {
            const n = c + 1
            if (n >= 7) { setShowDebug(true); flash('Debug mode unlocked!') }
            return n
          })
        }} style={{ cursor: 'pointer' }}>
          <Info size={20} /><div className="sr-text"><div className="sr-title">Oryn v{appVersion}</div><div className="sr-sub">Tap 7 times for debug menu · Free music app · No subscription</div></div>
        </div>
        {showDebug && (
          <div className="debug-panel fade-in">
            <div className="settings-title">🐛 Debug Menu</div>
            <div className="debug-info">Version: {appVersion}</div>
            <div className="debug-info">Theme: {themeKey}</div>
            <div className="debug-info">Accent: {accentKey} {customAccent}</div>
            <div className="debug-info">Font: {fontKey} ({fontSize})</div>
            <div className="debug-info">Tracks: {tracks.length}</div>
            <div className="debug-info">Liked: {liked.size}</div>
            <div className="debug-info">Offline: {offlineSongs.length}</div>
            <div className="debug-info">Jam: {jamMode || 'none'} ({jamRole})</div>
            <div className="debug-info">Nav style: {navStyle} ({navSize})</div>
            <div className="debug-info">Glass: {glassEffect ? 'on' : 'off'}</div>
            <div className="debug-info">BG: {bgType}</div>
            <div className="debug-info">Lang: {language}</div>
            <div className="debug-info">Anim: {animEnabled ? 'on' : 'off'}</div>
            <button className="settings-row danger" onClick={() => { localStorage.clear(); indexedDB.deleteDatabase('SpotifyCloneDB'); flash('All data cleared'); setShowDebug(false) }}>
              <Trash2 size={20} /><div className="sr-text"><div className="sr-title">Clear all data</div><div className="sr-sub">Reset everything (debug)</div></div>
            </button>
            <button className="settings-row" onClick={() => setShowDebug(false)}>
              <X size={20} /><div className="sr-text"><div className="sr-title">Close debug menu</div></div>
            </button>
          </div>
        )}
        <div className="settings-row static">
          <Zap size={20} /><div className="sr-text"><div className="sr-title">Offline songs: {offlineSongs.length}</div><div className="sr-sub">Stored on device via Filesystem API</div></div>
        </div>
      </div>
    </div>
  )

  const renderFriends = () => (
    <div className="view fade-in">
      <h1 className="page-title">Friends</h1>
      <div className="search-bar">
        <Search size={18} />
        <input placeholder="Search by username or ID…" value={query} onChange={e => setQuery(e.target.value)} />
      </div>
      <div className="info-card">
        <Users size={20} />
        <div>
          <div className="ic-title">Friends coming soon</div>
          <div className="ic-sub">Connect with Supabase to add friends, send requests, and see listening stats.</div>
        </div>
      </div>
      <div className="settings-group" style={{ marginTop: 16 }}>
        <div className="settings-title">Account</div>
        {account ? (
          <div className="settings-row static">
            <User size={20} /><div className="sr-text"><div className="sr-title">{account.name || account.email}</div><div className="sr-sub">Logged in</div></div>
            <button className="btn-small" onClick={doLogout}>Log out</button>
          </div>
        ) : (
          <button className="settings-row" onClick={() => { setShowAuth(true); setAuthMode('login') }}>
            <User size={20} /><div className="sr-text"><div className="sr-title">Sign in / Create account</div><div className="sr-sub">Connect to Supabase for friends & sync</div></div><ChevronRight size={18} />
          </button>
        )}
        <div className="settings-row static">
          <Cloud size={20} /><div className="sr-text"><div className="sr-title">Supabase</div><div className="sr-sub">Configured via supabaseConfig.js</div></div>
        </div>
      </div>
    </div>
  )

  const renderProfile = () => {
    if (!account) {
      return (
        <div className="view fade-in">
          <h1 className="page-title">Profile</h1>
          <div className="info-card" style={{ marginTop: 20 }}>
            <User size={24} />
            <div>
              <div className="ic-title">Sign in to view your profile</div>
              <div className="ic-sub">Create an account to sync your profile, stats, and settings across devices.</div>
            </div>
          </div>
          <button className="btn-primary" onClick={() => { setShowAuth(true); setAuthMode('signup') }} style={{ marginTop: 16, width: '100%', justifyContent: 'center' }}>
            <User size={18} /> Create Account
          </button>
          <button className="btn-ghost" onClick={() => { setShowAuth(true); setAuthMode('login') }} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
            Sign In
          </button>
        </div>
      )
    }
    return (
    <div className="view fade-in">
      <div className="profile-header-tiktok">
        <button className="settings-gear" onClick={() => setView('settings')}>
          <Settings size={22} />
        </button>
        <div className="profile-avatar-large">
          <Avatar profile={profile} size={88} onClick={() => profileFileRef.current?.click()} />
          <button className="edit-pencil" onClick={() => setEditingProfile(true)}>
            <Pencil size={14} />
          </button>
        </div>
        <div className="profile-info-tiktok">
          <h1 className="profile-name-large">{profile.name}</h1>
          <div className="profile-username">@{account?.profile?.username || account?.user?.email?.split('@')[0] || 'guest'}</div>
          <div className="profile-bio">{profile.bio || 'No bio yet'}</div>
        </div>
      </div>
      <div className="profile-stats-row">
        <div className="stat-item">
          <div className="stat-value">{tracks.length}</div>
          <div className="stat-label">Songs</div>
        </div>
        <div className="stat-item">
          <div className="stat-value">{liked.size}</div>
          <div className="stat-label">Liked</div>
        </div>
        <div className="stat-item">
          <div className="stat-value">{offlineSongs.length}</div>
          <div className="stat-label">Offline</div>
        </div>
      </div>
      {editingProfile && (
        <div className="settings-group" style={{ marginTop: 16 }}>
          <input className="profile-input" value={profile.name} onChange={e => saveProfile({ name: e.target.value })} placeholder="Display name" />
          <input className="profile-input" value={profile.bio} onChange={e => saveProfile({ bio: e.target.value })} placeholder="Bio (optional)" />
          {account?.profile?.username && (
            <div style={{ marginTop: 8 }}>
              <input className="profile-input" placeholder="New username (letters & numbers)" 
                onKeyDown={async (e) => {
                  if (e.key === 'Enter') {
                    try {
                      const supabase = await import('./supabase.js')
                      const updated = await supabase.changeUsername(account.user.id, e.target.value)
                      setAccount(prev => ({ ...prev, profile: { ...prev.profile, username: updated.username } }))
                      saveProfile({ name: updated.display_name })
                      flash('Username changed!')
                      e.target.value = ''
                    } catch (err) { flash(err?.message || 'Failed to change username') }
                  }
                }} />
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>Press Enter to change. Max 2 changes per month.</div>
            </div>
          )}
          <button className="btn-small" onClick={() => setEditingProfile(false)} style={{ marginTop: 8 }}>Done</button>
        </div>
      )}
      <input ref={profileFileRef} type="file" accept="image/*" hidden onChange={onPhotoPicked} />
      <div className="settings-group" style={{ marginTop: 16 }}>
        <div className="settings-title">Stats</div>
        <div className="settings-row static">
          <Music size={20} /><div className="sr-text"><div className="sr-title">Songs in library</div><div className="sr-sub">{tracks.length}</div></div>
        </div>
        <div className="settings-row static">
          <Heart size={20} /><div className="sr-text"><div className="sr-title">Liked songs</div><div className="sr-sub">{liked.size}</div></div>
        </div>
        <div className="settings-row static">
          <Download size={20} /><div className="sr-text"><div className="sr-title">Offline downloads</div><div className="sr-sub">{offlineSongs.length}</div></div>
        </div>
      </div>
      {/* Settings accessible via gear icon (top right) */}
      {/* Account management is in Settings tab */}
    </div>
  )
  }

  const views = { home: renderHome, search: renderSearch, library: renderLibrary, friends: renderFriends, jam: renderJam, profile: renderProfile, settings: renderSettings }

  return (
    <div className="app" style={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-size-base)' }}>
      {/* Greeting removed per user request */}
      {updateInfo && (
        <div className="update-banner fade-in">
          <div className="ub-info">
            <Zap size={18} />
            <div><div className="ub-title">Update available: v{updateInfo.version}</div><div className="ub-sub">You're on v{appVersion}. Tap to update.</div></div>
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
      {current && (
      <footer className={`player ${playerMinimized ? 'minimized' : ''} ${playing ? 'playing' : ''}`} onClick={() => setPlayerMinimized(false)}>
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
      )}
      <nav className={`bottom-nav ${navVisible ? 'visible' : 'hidden'} style-${navStyle} size-${navSize}`}>
        {[
          { id: 'home', icon: Home, label: 'Home' },
          { id: 'friends', icon: Users, label: 'Friends' },
          { id: 'jam', icon: Radio, label: 'Jam' },
          { id: 'profile', icon: User, label: 'Profile' },
        ].map(({ id, icon: Icon, label }) => (
          <button key={id} className={`nav-item ${view === id ? 'active' : ''}`} onClick={() => { setView(id); resetNavTimer() }}>
            <Icon size={22} /><span>{label}</span>
            {view === id && <span className="nav-dot" />}
          </button>
        ))}
      </nav>
      <input ref={fileInputRef} type="file" accept="audio/*" multiple hidden onChange={onFilesPicked} />

      {showAuth && (
        <div className="auth-overlay fade-in">
          <div className="auth-card">
            <div className="auth-header">
              <h2>{authMode === 'login' ? 'Sign In' : 'Create Account'}</h2>
              <button className="icon-btn" onClick={() => setShowAuth(false)}><X size={20} /></button>
            </div>
            {authError && <div className="auth-error">{authError}</div>}
            {authMode === 'signup' && (
              <>
                <input className="auth-input" placeholder="Username (letters & numbers only)" value={authEmail} onChange={e => setAuthEmail(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))} />
                <input className="auth-input" placeholder="Email" type="email" value={authName} onChange={e => setAuthName(e.target.value)} />
                <input className="auth-input" placeholder="Password" type="password" value={authPass} onChange={e => setAuthPass(e.target.value)} />
                <input className="auth-input" placeholder="Confirm password" type="password" value={authPass2 || ''} onChange={e => setAuthPass2(e.target.value)} />
              </>
            )}
            {authMode === 'login' && (
              <>
                <input className="auth-input" placeholder="Email" type="email" value={authEmail} onChange={e => setAuthEmail(e.target.value)} />
                <input className="auth-input" placeholder="Password" type="password" value={authPass} onChange={e => setAuthPass(e.target.value)} />
                <button className="btn-ghost" onClick={() => {
                  if (!authEmail) { setAuthError('Enter your email first'); return }
                  // Show masked email confirmation
                  const masked = authEmail.replace(/(.{1})(.*)(@.*)/, '$1****$3')
                  if (!window.confirm('Send password reset link to ' + masked + '?')) return
                  setAuthLoading(true)
                  import('./supabase.js').then(async (supabase) => {
                    try {
                      await supabase.resetPassword(authEmail)
                      flash('Password reset email sent to ' + masked)
                      setAuthError('')
                    } catch (e) {
                      setAuthError(e?.message || 'Reset failed')
                    } finally { setAuthLoading(false) }
                  })
                }} style={{ width: '100%', justifyContent: 'center', marginTop: 4, fontSize: 12 }}>
                  Forgot password?
                </button>
              </>
            )}
            <button className="btn-primary" onClick={authMode === 'login' ? doLogin : doSignup} disabled={authLoading} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
              {authLoading ? <span className="spinner" /> : (authMode === 'login' ? 'Sign In' : 'Create Account')}
            </button>
            <button className="btn-ghost" onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
              {authMode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Sign in'}
            </button>
            <div className="auth-hint">Your account syncs across devices.</div>
          </div>
        </div>
      )}

      {showResetPassword && (
        <div className="auth-overlay fade-in">
          <div className="auth-card">
            <div className="auth-header">
              <h2>Set New Password</h2>
              <button className="icon-btn" onClick={() => setShowResetPassword(false)}><X size={20} /></button>
            </div>
            {authError && <div className="auth-error">{authError}</div>}
            <input className="auth-input" placeholder="New password (min 8 chars)" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
            <input className="auth-input" placeholder="Confirm new password" type="password" value={confirmNewPassword} onChange={e => setConfirmNewPassword(e.target.value)} />
            <button className="btn-primary" onClick={async () => {
              if (newPassword.length < 8) { setAuthError('Password must be at least 8 characters'); return }
              if (!/[A-Z]/.test(newPassword)) { setAuthError('Needs uppercase letter'); return }
              if (!/[a-z]/.test(newPassword)) { setAuthError('Needs lowercase letter'); return }
              if (!/[0-9]/.test(newPassword)) { setAuthError('Needs a number'); return }
              if (newPassword !== confirmNewPassword) { setAuthError('Passwords do not match'); return }
              setAuthLoading(true); setAuthError('')
              try {
                const supabase = await import('./supabase.js')
                const client = supabase.getSupabase()
                if (client) {
                  const { error } = await client.auth.updateUser({ password: newPassword })
                  if (error) throw error
                  flash('Password updated successfully!')
                  setShowResetPassword(false)
                  setNewPassword('')
                  setConfirmNewPassword('')
                }
              } catch (e) {
                setAuthError(e?.message || 'Failed to update password')
              } finally { setAuthLoading(false) }
            }} disabled={authLoading} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
              {authLoading ? <span className="spinner" /> : 'Update Password'}
            </button>
          </div>
        </div>
      )}

      {confirmDialog && (
        <div className="auth-overlay fade-in">
          <div className="auth-card">
            <div className="auth-header">
              <h2>{confirmDialog.title}</h2>
            </div>
            <div className="auth-error" style={{ background: 'rgba(233,20,41,0.1)', color: 'var(--text)' }}>
              {confirmDialog.message}
            </div>
            {confirmDialog.confirmText && (
              <div style={{ marginTop: 12 }}>
                <input className="auth-input" placeholder={'Type "' + confirmDialog.confirmText + '" to confirm'} 
                  onChange={e => {
                    if (e.target.value === confirmDialog.confirmText) {
                      if (confirmDialog.countdown && countdown === 0) {
                        setCountdown(confirmDialog.countdown)
                        const timer = setInterval(() => {
                          setCountdown(c => {
                            if (c <= 1) { clearInterval(timer); return 0 }
                            return c - 1
                          })
                        }, 1000)
                      }
                      if (countdown === 0 && !confirmDialog.countdown) {
                        confirmDialog.onConfirm()
                      }
                    }
                  }} />
                {countdown > 0 && (
                  <div style={{ textAlign: 'center', marginTop: 8, color: 'var(--text-2)', fontSize: 13 }}>
                    Confirm in {countdown} seconds...
                  </div>
                )}
                {confirmDialog.countdown && countdown === 0 && (
                  <button className="btn-primary danger" onClick={confirmDialog.onConfirm} style={{ width: '100%', justifyContent: 'center', marginTop: 8, background: '#e91429' }}>
                    Confirm Delete
                  </button>
                )}
              </div>
            )}
            {!confirmDialog.confirmText && (
              <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                <button className="btn-primary" onClick={confirmDialog.onConfirm} style={{ flex: 1, justifyContent: 'center' }}>Confirm</button>
                <button className="btn-ghost" onClick={() => setConfirmDialog(null)} style={{ flex: 1, justifyContent: 'center' }}>Cancel</button>
              </div>
            )}
            <button className="btn-ghost" onClick={() => { setConfirmDialog(null); setCountdown(0) }} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
              Cancel
            </button>
          </div>
        </div>
      )}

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
