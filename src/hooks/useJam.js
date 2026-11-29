// Jam hook — manages jam session state and sync

import { useState, useCallback, useRef } from 'react'
import { JamSync } from '../jamSync.js'

export function useJam(profile) {
  const [jamMode, setJamMode] = useState(null) // null | 'create' | 'join' | 'lobby'
  const [jamType, setJamType] = useState('offline') // 'offline' | 'online'
  const [jamCode, setJamCode] = useState('')
  const [jamInput, setJamInput] = useState('')
  const [jamParticipants, setJamParticipants] = useState([])
  const [jamRole, setJamRole] = useState('member') // 'leader' | 'admin' | 'member'
  const [jamConnected, setJamConnected] = useState(false)
  const [copied, setCopied] = useState(false)
  const jamSyncRef = useRef(null)
  const peerRef = useRef(null)
  const connectionsRef = useRef([])

  const generateCode = () => Math.random().toString(36).substring(2, 8).toUpperCase()

  const startJam = useCallback((type) => {
    setJamType(type)
    setJamMode('create')
    const code = generateCode()
    setJamCode(code)
    setJamRole('leader')
    setJamParticipants([{ id: 'me', name: profile.name, photo: profile.photo, role: 'leader' }])
    setJamConnected(false)
  }, [profile])

  const joinJam = useCallback(() => {
    if (!jamInput.trim()) return false
    const code = jamInput.toUpperCase()
    setJamCode(code)
    setJamMode('lobby')
    setJamRole('member')
    setJamParticipants([{ id: 'me', name: profile.name, photo: profile.photo, role: 'member' }])
    setJamConnected(false)
    return true
  }, [jamInput, profile])

  const leaveJam = useCallback(() => {
    setJamMode(null)
    setJamCode('')
    setJamInput('')
    setJamParticipants([])
    setJamConnected(false)
    setJamRole('member')
    if (jamSyncRef.current) {
      jamSyncRef.current.destroy()
      jamSyncRef.current = null
    }
  }, [])

  const promoteToAdmin = useCallback((participantId) => {
    setJamParticipants(prev => prev.map(p =>
      p.id === participantId ? { ...p, role: 'admin' } : p
    ))
  }, [])

  const copyCode = useCallback(() => {
    navigator.clipboard?.writeText(jamCode).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }, [jamCode])

  return {
    jamMode, setJamMode, jamType, setJamType, jamCode, setJamCode,
    jamInput, setJamInput, jamParticipants, setJamParticipants,
    jamRole, setJamRole, jamConnected, setJamConnected, copied,
    jamSyncRef, peerRef, connectionsRef,
    startJam, joinJam, leaveJam, promoteToAdmin, copyCode,
  }
}
