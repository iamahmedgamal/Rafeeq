import { SITE_ORIGIN } from '../site/siteOrigin.js'
import { STORE_BUILD } from './buildFlavours.js'
import { isRafeeqPlayListing } from './playListing.js'

export const APP_VERSION = import.meta.env?.VITE_RAFEEQ_WEB_BUILD?.version || '2.12.0'
// Google Play build: the store owns updates, so the in-app APK self-update path stays off.
export const IS_PLAY_BUILD = import.meta.env?.VITE_PLAY_BUILD === '1'
export const APP_BUILD = import.meta.env?.VITE_RAFEEQ_WEB_BUILD?.build || 490
export const APP_RELEASE_NOTES = "خطوط ميكروباص بين المواقف، شعارات منتجات أكتر، مواقع ضرائب، وتحسينات في الأسعار والشكل. أسعار الأتوبيسات والقطارات محدّثة لليوم."

export function isNewerBuild(remoteBuild, currentBuild = APP_BUILD) {
  return Number(remoteBuild) > Number(currentBuild)
}

export async function installedAppVersion() {
  try {
    const info=await globalThis.window?.Capacitor?.Plugins?.App?.getInfo()
    const build=Number(info?.build)
    if(info?.version&&Number.isSafeInteger(build)&&build>0)return {version:info.version,build,source:'native'}
  }catch{}
  // The two constants above are the WEB bundle's build, not the APK on this device. They are the right answer for a
  // browser session, which has no installed app, and they are marked as such so a native record never borrows them.
  return {version:APP_VERSION,build:APP_BUILD,source:'bundle'}
}

// What a user record is allowed to say about the version it runs. A native install whose own version could not be
// read records nothing rather than the bundle's constant: the constant names a web build, so on an installed app it
// becomes a version no release ever published, and the overview then compares installs against a release they never
// had. 2.10.58 was exactly that - a bundle number between 6 and 13 December 2026, never a tag and never a release -
// and 513 records carried it (19 Dec 2026).
export function versionFieldsForRecord(installed, isNative) {
  if(!installed||!installed.version)return {}
  if(isNative&&installed.source!=='native')return {}
  return {appVersion:installed.version,appBuild:installed.build}
}

// Same origin as PROD_API_ORIGIN in utils/apiBase.js.
export async function checkForAppUpdate(manifestUrl = `${SITE_ORIGIN}/api/account?action=android_release`) {
  if (STORE_BUILD) return null
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 4000)
  try {
    const installed=await installedAppVersion()
    const res = await fetch(manifestUrl, { signal: ctrl.signal, cache:'no-store' })
    if (!res.ok) return null
    const data = await res.json()
    const expected='https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v'+data?.version+'/rafeeq.apk'
    if (data?.packageName==='eg.rafeeq.app' && typeof data.version==='string' && /^\d+\.\d+\.\d+$/.test(data.version) &&
      Number.isInteger(data.build) && data.build>0 && /^[a-f0-9]{64}$/.test(data.apkSha256) &&
      data.apkUrl===expected && isNewerBuild(data.build, installed.build)) return data
    if (data?.packageName==='eg.rafeeq.app' && Number.isInteger(data?.build) && data.build>installed.build &&
      (data.apkUrl!==expected || !/^[a-f0-9]{64}$/.test(data.apkSha256 || ''))) {
      const error = Object.assign(new Error('Published update metadata did not match its versioned APK URL or SHA-256.'), { code: 'invalid_update_manifest' })
      console.warn('Android update manifest rejected:', error.message)
      throw error
    }
    return null
  } catch (error) {
    if (error?.code === 'invalid_update_manifest') throw error
    return null
  } finally {
    clearTimeout(timer)
  }
}

// The web-bundle OTA branch that used to sit here is deleted, not gated. It called
// CapacitorUpdater.download/set on a bundleUrl taken straight from the manifest: no pinned origin,
// no sha256 over the downloaded bytes, so whoever filled that field chose the code the app ran.
// The plugin is not a dependency (not in package.json, node_modules or vendor), which made the
// branch dormant rather than safe: one `npm i` would have woken it. Deleting the call site is the
// guarantee. Do not reinstall the plugin and reconnect it; the APK path is the only update path,
// and it pins apkUrl to the release URL and verifies apkSha256 before installing.
export async function applyOtaOrStoreUpdate(updateInfo, fallbackStoreUrl = '') {
  if (STORE_BUILD) return { mode: 'none', ok: false }
  const target = updateInfo?.apkUrl || fallbackStoreUrl
  if (target) {
    window.open(target, '_blank', 'noopener,noreferrer')
    return { mode: 'external', ok: true }
  }
  return { mode: 'none', ok: false }
}

export async function downloadAndInstallApk(update, onProgress) {
  if (STORE_BUILD) return false
  if (!update?.apkUrl || !update.apkSha256) return false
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
        await installer.downloadAndInstall({ url:update.apkUrl, build:update.build, sha256:update.apkSha256 })
        return true
      } finally {
        listener?.remove?.()
      }
    }
  } catch (e) {
    const errMsg = String(e?.message || e || '')
    if (errMsg.includes('NEEDS_PERMISSION')) return 'needs_permission'
    if (typeof window !== 'undefined' && window.Capacitor?.isNativePlatform?.() && window.Capacitor?.Plugins?.ApkInstaller?.downloadAndInstall) {
      const reasons={INVALID_APK:'الملف اللي اتحمّل ما طابقش الإصدار المنشور.',SIGNATURE_MISMATCH:'توقيع التحديث مختلف عن توقيع النسخة المثبّتة.',ALREADY_INSTALLED:'الإصدار ده موجود بالفعل.',DOWNLOAD_IN_PROGRESS:'التنزيل شغّال بالفعل.'}
      return 'error:' + (reasons[errMsg] || 'التحديث ما اكتملش. جرّب تاني.')
    }
  }
  return false
}

// The site build opens the APK it just checked; the store build must never point at a download outside the store, so
// it opens only Rafeeq's own Play listing - and when the settings publish no listing there is nothing honest to open,
// so it opens nothing and says so. A store address of its own is not a fallback: checked 23 Dec 2026, the listing
// answers 404.
export function openUpdateInBrowser(url) {
  const target = STORE_BUILD ? (isRafeeqPlayListing(url) ? url : '') : url
  if (!target) return false
  try { window.open(target, '_blank', 'noopener,noreferrer'); return true } catch { return false }
}

// The build a support or suggestion ticket names. A ticket is read on the desk and in the exports, so it carries the
// same rule as a user record: the installed app's own version when it can be read, and nothing when it cannot. The web
// constant is the site's build, and on an installed app it is a version the device never ran.
export async function ticketAppVersion() {
  const info = await installedAppVersion()
  const native = !!globalThis.window?.Capacitor?.isNativePlatform?.()
  if (native && info.source !== 'native') return ''
  return info.version ? `v${info.version} (Build ${info.build})` : ''
}
