// In-app update service — checks for new versions
// APP_VERSION is the fallback for browser mode. On Android, the version is read from the APK automatically.
export const APP_VERSION = '0.5.7'

// Get the actual app version (from native plugin on Android, fallback to APP_VERSION in browser)
export async function getAppVersion() {
  const cap = window.Capacitor
  if (cap?.Plugins?.AppInfo) {
    try {
      const info = await cap.Plugins.AppInfo.getVersion()
      if (info?.version) return info.version
    } catch (e) { console.warn('AppInfo failed', e) }
  }
  return APP_VERSION
}

const VERSION_URL = 'https://raw.githubusercontent.com/Miv1x/SpotifyClone/main/version.json'
const RELEASES_URL = 'https://api.github.com/repos/Miv1x/SpotifyClone/releases'

export async function checkForUpdate() {
  try {
    const currentVersion = await getAppVersion()

    // Cache: only check once per hour
    const lastCheck = localStorage.getItem('lastUpdateCheck')
    const cached = localStorage.getItem('cachedUpdateInfo')
    const now = Date.now()
    if (lastCheck && (now - parseInt(lastCheck)) < 1 * 60 * 60 * 1000) {
      if (cached && cached !== 'null') {
        const parsed = JSON.parse(cached)
        if (parsed && isNewer(parsed.version, currentVersion)) return parsed
      }
      return null
    }

    // Try version.json first (faster, no rate limit)
    let info = null
    try {
      const res = await fetch(VERSION_URL, { cache: 'no-store' })
      if (res.ok) {
        const data = await res.json()
        if (isNewer(data.version, currentVersion)) {
          info = {
            version: data.version,
            currentVersion: currentVersion,
            releaseNotes: data.releaseNotes || '',
            downloadUrl: data.downloadUrl || '',
            publishedAt: data.publishedAt || '',
          }
        }
      }
    } catch (e) { /* fall through to API */ }

    // Fallback to GitHub releases API
    if (!info) {
      try {
        const apiRes = await fetch(RELEASES_URL)
        if (apiRes.ok) {
          const releases = await apiRes.json()
          if (Array.isArray(releases) && releases.length > 0) {
            const latest = releases[0]
            const latestTag = (latest.tag_name || '').replace(/^v/, '')
            if (isNewer(latestTag, currentVersion)) {
              const apkAsset = (latest.assets || []).find(a => a.name.endsWith('.apk'))
              info = {
                version: latestTag,
                currentVersion: currentVersion,
                releaseNotes: latest.body || '',
                downloadUrl: apkAsset?.browser_download_url || latest.html_url,
                publishedAt: latest.published_at,
              }
            }
          }
        }
      } catch (e) { console.warn('GitHub API failed', e) }
    }

    localStorage.setItem('lastUpdateCheck', String(now))
    if (info) {
      localStorage.setItem('cachedUpdateInfo', JSON.stringify(info))
    } else {
      localStorage.setItem('cachedUpdateInfo', 'null')
    }
    return info
  } catch (e) {
    console.warn('Update check failed', e)
    return null
  }
}

export function isNewer(latest, current) {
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

export function clearUpdateCache() {
  localStorage.removeItem('lastUpdateCheck')
  localStorage.removeItem('cachedUpdateInfo')
}

// Fetch update history (all releases)
export async function getUpdateHistory() {
  try {
    const res = await fetch(RELEASES_URL)
    if (!res.ok) return []
    const releases = await res.json()
    if (!Array.isArray(releases)) return []
    return releases.map(r => ({
      version: (r.tag_name || '').replace(/^v/, ''),
      name: r.name || r.tag_name,
      notes: r.body || '',
      date: r.published_at,
      url: r.html_url,
      apkUrl: (r.assets || []).find(a => a.name.endsWith('.apk'))?.browser_download_url || null,
    }))
  } catch (e) {
    console.warn('Failed to fetch history', e)
    return []
  }
}
