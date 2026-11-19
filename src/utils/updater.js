export const APP_VERSION = '2.8.0'
export const APP_BUILD = 280
export const APP_RELEASE_NOTES = "إشعارات أندرويد بقت بتوصل بأولوية عالية من قناة «رسائل رفيق»، وجهازك بيتربط بالإشعارات أول ما تسمح بيها.\nزر «إشعار فوري» بيبعت إشعار واحد بس، والأجهزة القديمة بتتشال من قائمة الإرسال تلقائياً.\nالتطبيق مبقاش يطلب الموقع أول ما يفتح؛ الطقس ومواقيت الصلاة بيستخدموا موقعك بس لو سمحت بيه قبل كده.\nإصلاح زر «إجراءات سريعة» العائم، وحذف مكاتب مرور مكررة، وتحسينات في لوحة التحكم."

export function isNewerBuild(remoteBuild, currentBuild = APP_BUILD) {
  return Number(remoteBuild) > Number(currentBuild)
}

export async function checkForAppUpdate(manifestUrl = 'https://rafeeq-eg.vercel.app/version.json') {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 4000)
  try {
    const res = await fetch(`${manifestUrl}?t=${Date.now()}`, { signal: ctrl.signal })
    if (!res.ok) return null
    const data = await res.json()
    if (isNewerBuild(data?.build)) return data
    return null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function applyOtaOrStoreUpdate(updateInfo, fallbackStoreUrl = '') {
  if (updateInfo?.bundleUrl && window.Capacitor?.Plugins?.CapacitorUpdater) {
    const updater = window.Capacitor.Plugins.CapacitorUpdater
    const v = await updater.download({ url: updateInfo.bundleUrl, version: updateInfo.version })
    await updater.set(v)
    return { mode: 'ota', ok: true }
  }
  const target = updateInfo?.apkUrl || fallbackStoreUrl
  if (target) {
    window.open(target, '_blank', 'noopener,noreferrer')
    return { mode: 'external', ok: true }
  }
  return { mode: 'none', ok: false }
}

export async function downloadAndInstallApk(apkUrl, onProgress) {
  if (!apkUrl) return false
  try {
    const cap = typeof window !== 'undefined' ? window.Capacitor : null
    const installer = cap?.Plugins?.ApkInstaller
    if (cap?.isNativePlatform?.() && installer?.downloadAndInstall) {
      let listener = null
      if (typeof onProgress === 'function' && installer.addListener) {
        listener = await Promise.resolve(installer.addListener('apkProgress', ev => {
          if (typeof ev?.progress === 'number') onProgress(ev.progress)
        })).catch(() => null)
      }
      try {
        await installer.downloadAndInstall({ url: apkUrl })
        return true
      } finally {
        listener?.remove?.()
      }
    }
  } catch (e) {
    const errMsg = String(e?.message || e || '')
    if (errMsg.includes('NEEDS_PERMISSION')) return 'needs_permission'
    if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.ApkInstaller?.downloadAndInstall) {
      return 'error:' + (errMsg || 'تعذر التحميل داخل التطبيق')
    }
  }
  return false
}

export function openUpdateInBrowser(url) {
  if (!url) return false
  try { window.open(url, '_blank', 'noopener,noreferrer'); return true } catch { return false }
}
