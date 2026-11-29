// Audio playback controller — single source of truth for all playback state.
// All UI components (mini-player, full-screen player, jam) subscribe to this.

import { useState, useRef, useCallback, useEffect } from 'react'

export function usePlayer() {
  const audioRef = useRef(null)
  const audioCtxRef = useRef(null)
  const eqFiltersRef = useRef(null)

  const [current, setCurrent] = useState(null)
  const [playing, setPlaying] = useState(false)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [volume, setVolume] = useState(0.8)
  const [muted, setMuted] = useState(false)
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState(false)
  const [queue, setQueue] = useState([])
  const [queueIndex, setQueueIndex] = useState(0)

  // Initialize audio element
  useEffect(() => {
    const audio = new Audio()
    audio.volume = volume
    audio.crossOrigin = 'anonymous'
    audioRef.current = audio

    const onTime = () => setProgress(audio.currentTime)
    const onMeta = () => setDuration(audio.duration || 0)
    const onEnd = () => {
      if (repeat) { audio.currentTime = 0; audio.play().catch(() => {}) }
      else next()
    }
    audio.addEventListener('timeupdate', onTime)
    audio.addEventListener('loadedmetadata', onMeta)
    audio.addEventListener('ended', onEnd)

    // Media Session (lock screen controls)
    if ('mediaSession' in navigator) {
      navigator.mediaSession.setActionHandler('play', () => { audio.play(); setPlaying(true) })
      navigator.mediaSession.setActionHandler('pause', () => { audio.pause(); setPlaying(false) })
      navigator.mediaSession.setActionHandler('previoustrack', prev)
      navigator.mediaSession.setActionHandler('nexttrack', next)
    }

    return () => {
      audio.removeEventListener('timeupdate', onTime)
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.removeEventListener('ended', onEnd)
      audio.pause()
    }
  }, [])

  // Volume sync
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = muted ? 0 : volume
  }, [volume, muted])

  // EQ setup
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
    } catch (e) { console.warn('EQ init failed', e) }
  }, [])

  // Playback controls
  const play = useCallback((track) => {
    if (!track) return
    setCurrent(track)
    setProgress(0)
    const audio = audioRef.current
    if (audio && track.uri) {
      audio.src = track.uri
      setupEq()
      audio.play().catch(() => {})
      setPlaying(true)
      if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
          title: track.title, artist: track.artist, album: track.album,
        })
      }
    } else {
      setPlaying(true)
    }
  }, [setupEq])

  const pause = useCallback(() => {
    audioRef.current?.pause()
    setPlaying(false)
  }, [])

  const togglePlay = useCallback(() => {
    if (playing) pause()
    else {
      if (audioRef.current?.src) audioRef.current.play().catch(() => {})
      setPlaying(true)
    }
  }, [playing, pause])

  const next = useCallback(() => {
    if (queue.length > 0) {
      const nextIdx = (queueIndex + 1) % queue.length
      setQueueIndex(nextIdx)
      play(queue[nextIdx])
    }
  }, [queue, queueIndex, play])

  const prev = useCallback(() => {
    if (queue.length > 0) {
      const prevIdx = (queueIndex - 1 + queue.length) % queue.length
      setQueueIndex(prevIdx)
      play(queue[prevIdx])
    }
  }, [queue, queueIndex, play])

  const seek = useCallback((time) => {
    if (audioRef.current?.src) audioRef.current.currentTime = time
    setProgress(time)
  }, [])

  const setQueueAndPlay = useCallback((tracks, startIndex = 0) => {
    setQueue(tracks)
    setQueueIndex(startIndex)
    if (tracks[startIndex]) play(tracks[startIndex])
  }, [play])

  return {
    // State
    current, playing, progress, duration, volume, muted, shuffle, repeat, queue, queueIndex,
    // Controls
    play, pause, togglePlay, next, prev, seek, setVolume, setMuted, setShuffle, setRepeat,
    setQueueAndPlay, setupEq,
    // Refs
    audioRef,
  }
}
