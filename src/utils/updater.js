export const APP_VERSION = '2.6.1'
export const APP_BUILD = 261
export const APP_RELEASE_NOTES = "ترتيب أقسام الشاشة الرئيسية حسب الأولوية (المجتمع، الورق، المواصلات، الأسرة، الخزنة، صلاتك أولاً).\nتنظيم إعدادات الداشبورد في 4 تبويبات فرعية مريحة وسريعة.\nتبسيط نشر البوستات في المجتمع وإدارة الهاشتاجات من الداشبورد.\nتوسيع بيانات القاهرة والجيزة في المصالح والمواقف والأتوبيسات والمدارس وإصلاح إشعار الصوت."
export function isNewerBuild(remoteBuild, currentBuild = APP_BUILD) {
  return Number(remoteBuild) > Number(currentBuild)
}

export async function checkForAppUpdate(manifestUrl = 'https://rafeeq-eg.vercel.app/version.json') {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 4000)
  try {
    const res = await fetch(`${manifestUrl}?t=${Date.now()}`, { signal: ctrl.signal })
    clearTimeout(timer)
    if (!res.ok) return null
    const data = await res.json()
    if (isNewerBuild(data?.build)) return data
    return null
  } catch {
    clearTimeout(timer)
    return null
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
        listener = await installer.addListener('apkProgress', ev => {
          if (typeof ev?.progress === 'number') onProgress(ev.progress)
        }).catch(() => null)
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
  try { window.open(apkUrl, '_blank', 'noopener') } catch {}
  return false
}
export function openUpdateInBrowser(url) {
  if (!url) return false
  try { window.open(url, '_blank', 'noopener,noreferrer'); return true } catch { return false }
}
