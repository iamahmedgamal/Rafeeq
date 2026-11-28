import { SITE_ORIGIN } from '../site/siteOrigin.js'

export const APP_VERSION = import.meta.env?.VITE_RAFEEQ_WEB_BUILD?.version || '2.10.13'
// Google Play build: the store owns updates, so the in-app APK self-update path stays off.
export const IS_PLAY_BUILD = import.meta.env?.VITE_PLAY_BUILD === '1'
export const APP_BUILD = import.meta.env?.VITE_RAFEEQ_WEB_BUILD?.build || 305
export const APP_RELEASE_NOTES = "إيه الجديد في رفيق:\n- «مصروفاتك» بقت قسم لوحده في الصفحة الرئيسية، ومعاه ودجت المصاريف.\n- «بطاقة اليوم»: بطاقة جديدة كل يوم تحفظها وتبعتها لأي حد.\n- الصفحة الرئيسية مترتبة بالأولويات، وألوان أوضح في كل الثيمات.\n- ودجت الصلاة بالتاريخ الهجري وأيقونة طور القمر.\n- تجميع الأوراق الحكومية (جواز، رخصة، بطاقة، جواز زواج) وتحديث رسوم ومواقف المواصلات.\n- «بدّل منتجك»: بيانات منتجات وعلامات أكتر بمصادرها، وعلامات كتير بقت «مش مقاطعة» بمصدر، وشعارات أكتر.\n- تقدر ترتّب أقسام الصفحة الرئيسية زي ما تحب ويفضل محفوظ على موبايلك، وترجّع الترتيب الأصلي في أي وقت.\n- المدارس بفلتر المناطق، و«اسأل مجرّب» أنضف وأسهل.\n- إصلاح رسالة الراديو اللي كانت بتفضل ظاهرة."

export function isNewerBuild(remoteBuild, currentBuild = APP_BUILD) {
  return Number(remoteBuild) > Number(currentBuild)
}

export async function installedAppVersion() {
  try {
    const info=await globalThis.window?.Capacitor?.Plugins?.App?.getInfo()
    const build=Number(info?.build)
    if(info?.version&&Number.isSafeInteger(build)&&build>0)return {version:info.version,build}
  }catch{}
  return {version:APP_VERSION,build:APP_BUILD}
}

// Same origin as PROD_API_ORIGIN in utils/apiBase.js.
export async function checkForAppUpdate(manifestUrl = `${SITE_ORIGIN}/api/account?action=android_release`) {
  if (IS_PLAY_BUILD) return null
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 4000)
  try {
    const installed=await installedAppVersion()
    const res = await fetch(manifestUrl, { signal: ctrl.signal, cache:'no-store' })
    if (!res.ok) return null
    const data = await res.json()
    const expected='https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v'+data?.version+'/rafeeq.apk'
    if (data?.packageName==='eg.rafeeq.app' && /^\d+\.\d+\.\d+$/.test(data.version) &&
      Number.isInteger(data.build) && /^[a-f0-9]{64}$/.test(data.apkSha256) &&
      data.apkUrl===expected && isNewerBuild(data.build, installed.build)) return data
    return null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

export async function applyOtaOrStoreUpdate(updateInfo, fallbackStoreUrl = '') {
  if (IS_PLAY_BUILD) return { mode: 'none', ok: false }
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

export async function downloadAndInstallApk(update, onProgress) {
  if (IS_PLAY_BUILD) return false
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

export function openUpdateInBrowser(url) {
  if (!url) return false
  try { window.open(url, '_blank', 'noopener,noreferrer'); return true } catch { return false }
}
