// Settings hook — manages all user preferences

import { useState, useCallback, useEffect } from 'react'
import { safeSetItem, safeGetItem } from '../storage.js'

export function useSettings() {
  const [themeKey, setThemeKey] = useState(() => safeGetItem('theme', 'dark'))
  const [accentKey, setAccentKey] = useState(() => safeGetItem('accent', 'amber'))
  const [customAccent, setCustomAccent] = useState(() => safeGetItem('customAccent', ''))
  const [fontKey, setFontKey] = useState(() => safeGetItem('font', 'inter'))
  const [fontSize, setFontSize] = useState(() => safeGetItem('fontSize', 'medium'))
  const [navStyle, setNavStyle] = useState(() => safeGetItem('navStyle', 'default'))
  const [navSize, setNavSize] = useState(() => safeGetItem('navSize', 'medium'))
  const [glassEffect, setGlassEffect] = useState(() => safeGetItem('glass', 'true') !== 'false')
  const [bgType, setBgType] = useState(() => safeGetItem('bgType', 'default'))
  const [bgColor, setBgColor] = useState(() => safeGetItem('bgColor', ''))
  const [bgImage, setBgImage] = useState(() => safeGetItem('bgImage', ''))
  const [language, setLanguage] = useState(() => safeGetItem('language', 'en'))
  const [animEnabled, setAnimEnabled] = useState(() => safeGetItem('anim', 'true') !== 'false')
  const [sleepTimer, setSleepTimer] = useState(0)
  const [showEq, setShowEq] = useState(false)
  const [eq, setEq] = useState(() => {
    try { return JSON.parse(safeGetItem('eq', '{"bass":50,"mid":50,"treble":50}')) } catch { return { bass: 50, mid: 50, treble: 50 } }
  })
  const [bgPlayback, setBgPlayback] = useState(() => safeGetItem('bgPlayback', 'true') !== 'false')
  const [downloadQuality, setDownloadQuality] = useState(() => safeGetItem('downloadQuality', 'high'))

  // Persist all settings
  useEffect(() => { safeSetItem('theme', themeKey) }, [themeKey])
  useEffect(() => { safeSetItem('accent', accentKey) }, [accentKey])
  useEffect(() => { safeSetItem('customAccent', customAccent) }, [customAccent])
  useEffect(() => { safeSetItem('font', fontKey) }, [fontKey])
  useEffect(() => { safeSetItem('fontSize', fontSize) }, [fontSize])
  useEffect(() => { safeSetItem('navStyle', navStyle) }, [navStyle])
  useEffect(() => { safeSetItem('navSize', navSize) }, [navSize])
  useEffect(() => { safeSetItem('glass', glassEffect ? 'true' : 'false') }, [glassEffect])
  useEffect(() => { safeSetItem('bgType', bgType) }, [bgType])
  useEffect(() => { safeSetItem('bgColor', bgColor) }, [bgColor])
  useEffect(() => { safeSetItem('bgImage', bgImage) }, [bgImage])
  useEffect(() => { safeSetItem('language', language) }, [language])
  useEffect(() => { safeSetItem('anim', animEnabled ? 'true' : 'false') }, [animEnabled])
  useEffect(() => { safeSetItem('eq', JSON.stringify(eq)) }, [eq])
  useEffect(() => { safeSetItem('bgPlayback', bgPlayback ? 'true' : 'false') }, [bgPlayback])
  useEffect(() => { safeSetItem('downloadQuality', downloadQuality) }, [downloadQuality])

  const resetSettings = useCallback(() => {
    setThemeKey('dark')
    setAccentKey('amber')
    setCustomAccent('')
    setFontKey('inter')
    setFontSize('medium')
    setNavStyle('default')
    setNavSize('medium')
    setGlassEffect(true)
    setBgType('default')
    setBgColor('')
    setBgImage('')
    setLanguage('en')
    setAnimEnabled(true)
    setEq({ bass: 50, mid: 50, treble: 50 })
    setBgPlayback(true)
    setDownloadQuality('high')
  }, [])

  return {
    themeKey, setThemeKey,
    accentKey, setAccentKey,
    customAccent, setCustomAccent,
    fontKey, setFontKey,
    fontSize, setFontSize,
    navStyle, setNavStyle,
    navSize, setNavSize,
    glassEffect, setGlassEffect,
    bgType, setBgType,
    bgColor, setBgColor,
    bgImage, setBgImage,
    language, setLanguage,
    animEnabled, setAnimEnabled,
    sleepTimer, setSleepTimer,
    showEq, setShowEq,
    eq, setEq,
    bgPlayback, setBgPlayback,
    downloadQuality, setDownloadQuality,
    resetSettings,
  }
}
