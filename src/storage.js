// IndexedDB storage for large data (profile photos, tracks, etc.)
// localStorage has ~5-10MB limit; IndexedDB can store much more

const DB_NAME = 'SpotifyCloneDB'
const DB_VERSION = 1

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => {
      const db = e.target.result
      if (!db.objectStoreNames.contains('kv')) {
        db.createObjectStore('kv', { keyPath: 'key' })
      }
    }
    req.onsuccess = (e) => resolve(e.target.result)
    req.onerror = (e) => reject(e.target.error)
  })
}

export async function idbSet(key, value) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite')
    const store = tx.objectStore('kv')
    store.put({ key, value })
    tx.oncomplete = () => resolve(true)
    tx.onerror = (e) => reject(e.target.error)
  })
}

export async function idbGet(key) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readonly')
    const store = tx.objectStore('kv')
    const req = store.get(key)
    req.onsuccess = () => resolve(req.result ? req.result.value : null)
    req.onerror = (e) => reject(e.target.error)
  })
}

export async function idbRemove(key) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction('kv', 'readwrite')
    const store = tx.objectStore('kv')
    store.delete(key)
    tx.oncomplete = () => resolve(true)
    tx.onerror = (e) => reject(e.target.error)
  })
}

// Safe localStorage wrapper (handles quota errors)
export function safeSetItem(key, value) {
  try {
    localStorage.setItem(key, value)
    return true
  } catch (e) {
    console.warn('localStorage quota exceeded for', key, e)
    return false
  }
}

export function safeGetItem(key, fallback = null) {
  try {
    const v = localStorage.getItem(key)
    return v !== null ? v : fallback
  } catch (e) {
    return fallback
  }
}
