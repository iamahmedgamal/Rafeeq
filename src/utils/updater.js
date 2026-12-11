export const APP_VERSION = import.meta.env?.VITE_RAFEEQ_WEB_BUILD?.version || '2.10.58'
// Google Play build: the store owns updates, so the in-app APK self-update path stays off.
export const IS_PLAY_BUILD = import.meta.env?.VITE_PLAY_BUILD === '1'
export const APP_BUILD = import.meta.env?.VITE_RAFEEQ_WEB_BUILD?.build || 405
export const APP_RELEASE_NOTES = ""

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

// There is no in-app update path. A published app may not install an APK from outside the store it came from
// (Google Play: Device and Network Abuse), and the site build ships the same code, so the branch that downloaded
// and installed an APK is deleted rather than gated: an install path that only runs when a build flag is off is one
// forgotten flag away from shipping. Updates arrive through the store; the only thing left here opens a link.
export function openUpdateInBrowser(url) {
  if (!url) return false
  try { window.open(url, '_blank', 'noopener,noreferrer'); return true } catch { return false }
}
