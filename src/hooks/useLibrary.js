// Music library hook — manages tracks, scanning, favorites, playlists

import { useState, useCallback, useEffect } from 'react'
import { safeSetItem, safeGetItem } from '../storage.js'

export function useLibrary() {
  const [tracks, setTracks] = useState(() => {
    try { return JSON.parse(safeGetItem('tracks', '[]')) } catch { return [] }
  })
  const [liked, setLiked] = useState(() => {
    try { return new Set(JSON.parse(safeGetItem('liked', '[]'))) } catch { return new Set() }
  })
  const [scanning, setScanning] = useState(false)
  const [scanMsg, setScanMsg] = useState('')
  const [offlineSongs, setOfflineSongs] = useState(() => {
    try { return JSON.parse(safeGetItem('offline', '[]')) } catch { return [] }
  })

  // Persist tracks
  useEffect(() => {
    safeSetItem('tracks', JSON.stringify(tracks))
  }, [tracks])

  // Persist liked
  useEffect(() => {
    safeSetItem('liked', JSON.stringify([...liked]))
  }, [liked])

  // Persist offline
  useEffect(() => {
    safeSetItem('offline', JSON.stringify(offlineSongs))
  }, [offlineSongs])

  const toggleLike = useCallback((id) => {
    setLiked(prev => {
      const n = new Set(prev)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  }, [])

  const isLiked = useCallback((id) => liked.has(id), [liked])

  const addTracks = useCallback((newTracks) => {
    setTracks(prev => [...newTracks, ...prev.filter(t => !String(t.id).startsWith('local-'))])
  }, [])

  const removeTrack = useCallback((id) => {
    setTracks(prev => prev.filter(t => t.id !== id))
  }, [])

  const clearLibrary = useCallback(() => {
    setTracks([])
    setLiked(new Set())
  }, [])

  const downloadTrack = useCallback((track, setDownloading) => {
    // Handled in component for now
  }, [])

  return {
    tracks, setTracks, liked, toggleLike, isLiked,
    scanning, setScanning, scanMsg, setScanMsg,
    offlineSongs, setOfflineSongs,
    addTracks, removeTrack, clearLibrary,
  }
}
