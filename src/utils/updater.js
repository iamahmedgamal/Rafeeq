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
// forgotten flag away from shipping. Updates arrive through the store.
//
// The one thing left is a link opener, and it is pinned to the store listing: it takes no URL from a caller, so a
// push payload or a stale constant cannot turn it back into a download. Anything that is not the Play listing for
// this package is refused, not opened.
export const PLAY_LISTING_URL = 'https://play.google.com/store/apps/details?id=eg.rafeeq.app'
export function openPlayListing(url = PLAY_LISTING_URL) {
  if (String(url || '') !== PLAY_LISTING_URL) return false
  try { window.open(PLAY_LISTING_URL, '_blank', 'noopener,noreferrer'); return true } catch { return false }
}
