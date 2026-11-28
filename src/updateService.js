// In-app update service — checks GitHub releases for new versions
export const APP_VERSION = '0.4.0'
export const GITHUB_REPO = 'Miv1x/SpotifyClone'

export async function checkForUpdate() {
  try {
    const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}/releases/latest`, {
      headers: { 'Accept': 'application/vnd.github.v3+json' },
    })
    if (!res.ok) return null
    const data = await res.json()
    const latestTag = (data.tag_name || '').replace(/^v/, '')
    const current = APP_VERSION
    if (isNewer(latestTag, current)) {
      // Find APK asset
      const apkAsset = (data.assets || []).find(a => a.name.endsWith('.apk'))
      return {
        version: latestTag,
        currentVersion: current,
        releaseNotes: data.body || '',
        downloadUrl: apkAsset?.browser_download_url || data.html_url,
        publishedAt: data.published_at,
      }
    }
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
  // Browser fallback: open download link
  window.open(downloadUrl, '_blank')
  return { status: 'opened' }
}
