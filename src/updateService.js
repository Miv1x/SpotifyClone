// In-app update service — checks for new versions
export const APP_VERSION = '0.5.2'

// Use raw.githubusercontent.com (higher rate limits than api.github.com)
const VERSION_URL = 'https://raw.githubusercontent.com/Miv1x/SpotifyClone/main/version.json'

export async function checkForUpdate() {
  try {
    // Cache: only check once per hour (shorter for testing)
    const lastCheck = localStorage.getItem('lastUpdateCheck')
    const cached = localStorage.getItem('cachedUpdateInfo')
    const now = Date.now()
    if (lastCheck && (now - parseInt(lastCheck)) < 1 * 60 * 60 * 1000) {
      if (cached && cached !== 'null') {
        const parsed = JSON.parse(cached)
        // Only return cached if version is actually newer
        if (parsed && isNewer(parsed.version, APP_VERSION)) return parsed
      }
      return null
    }

    const res = await fetch(VERSION_URL, { cache: 'no-store' })
    if (!res.ok) {
      // Fallback to GitHub releases API
      const apiRes = await fetch('https://api.github.com/repos/Miv1x/SpotifyClone/releases/latest')
      if (!apiRes.ok) return null
      const data = await apiRes.json()
      const latestTag = (data.tag_name || '').replace(/^v/, '')
      if (isNewer(latestTag, APP_VERSION)) {
        const apkAsset = (data.assets || []).find(a => a.name.endsWith('.apk'))
        const info = {
          version: latestTag,
          currentVersion: APP_VERSION,
          releaseNotes: data.body || '',
          downloadUrl: apkAsset?.browser_download_url || data.html_url,
          publishedAt: data.published_at,
        }
        localStorage.setItem('lastUpdateCheck', String(now))
        localStorage.setItem('cachedUpdateInfo', JSON.stringify(info))
        return info
      }
      localStorage.setItem('lastUpdateCheck', String(now))
      localStorage.setItem('cachedUpdateInfo', 'null')
      return null
    }

    const data = await res.json()
    if (isNewer(data.version, APP_VERSION)) {
      const info = {
        version: data.version,
        currentVersion: APP_VERSION,
        releaseNotes: data.releaseNotes || '',
        downloadUrl: data.downloadUrl || '',
        publishedAt: data.publishedAt || '',
      }
      localStorage.setItem('lastUpdateCheck', String(now))
      localStorage.setItem('cachedUpdateInfo', JSON.stringify(info))
      return info
    }
    localStorage.setItem('lastUpdateCheck', String(now))
    localStorage.setItem('cachedUpdateInfo', 'null')
    return null
  } catch (e) {
    console.warn('Update check failed', e)
    return null
  }
}

function isNewer(latest, current) {
  const l = latest.split('.').map(Number)
  const c = current.split('.').map(Number)
  for (let i = 0; i < Math.max(l.length, c.length); i++) {
    const a = l[i] || 0
    const b = c[i] || 0
    if (a > b) return true
    if (a < b) return false
  }
  return false
}

export async function downloadAndInstall(downloadUrl, onProgress) {
  const cap = window.Capacitor
  if (cap?.Plugins?.AppUpdater) {
    return await cap.Plugins.AppUpdater.downloadAndInstall({ url: downloadUrl })
  }
  window.open(downloadUrl, '_blank')
  return { status: 'opened' }
}

// Force re-check (clears cache)
export function clearUpdateCache() {
  localStorage.removeItem('lastUpdateCheck')
  localStorage.removeItem('cachedUpdateInfo')
}
