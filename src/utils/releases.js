import { APP_RELEASE_NOTES } from './updater.js'
import { SITE_ORIGIN } from '../site/siteOrigin.js'

// Where the published APK announces itself. The app reads the same route when it checks for an update.
export const RELEASE_MANIFEST_URL = `${SITE_ORIGIN}/api/account?action=android_release`

// The build that is actually published, read when the screen renders. The stored latestBuild only moves when
// someone saves the settings form, so a screen that prints it as the current release goes stale without saying
// so. Returns null when the route does not answer with a usable build, and the caller says it was not read.
export async function readPublishedRelease(fetchImpl = typeof fetch === 'function' ? fetch : null, url = RELEASE_MANIFEST_URL) {
  if (!fetchImpl) return null
  try {
    const response = await fetchImpl(url, { headers: { accept: 'application/json' }, cache: 'no-store' })
    if (!response.ok) return null
    const data = await response.json()
    const build = Number(data?.build)
    if (!Number.isInteger(build) || build <= 0) return null
    return { build, version: typeof data.version === 'string' ? data.version : '', apkSha256: typeof data.apkSha256 === 'string' ? data.apkSha256 : '' }
  } catch {
    return null
  }
}
// Decides how an update is presented. Controlled from the dashboard (settings/app):
//   updateMode: 'optional' (default) | 'mandatory' | 'silent'
//   minSupportedBuild: builds below this are forced to update even when updateMode is optional
//   showWhatsNew: show a one-time "What's new" sheet after the user updates
//   releaseNotesAr / releaseNotesEn: text for that sheet (falls back to version.json notes)

// The floor the app applies when the config never arrived. A prompt that a failed Firestore read or a failed
// release-manifest fetch can delete is not a mandatory update, so build numbers below this one are told to update
// whether or not any network call succeeded. It moves only when a later release raises it on purpose.
export const MIN_SUPPORTED_FALLBACK = 398
// Where the blocking screen sends someone when there is no APK link yet. A user told to update with no way to
// update is worse than no prompt at all.
// A Play install must never be sent to the APK page: sideloading is not the update path it was
// given, and the store listing is. Kept beside the fallback so the two are read together.
export const PLAY_LISTING_URL = 'https://play.google.com/store/apps/details?id=eg.rafeeq.app'
export const UPDATE_FALLBACK_URL = 'https://rafeeq-eg.pages.dev/install'

export function decideUpdateUi({ currentBuild, remote, cfg = {}, dismissedBuild = 0, configRead = true }) {
  const build = Number(currentBuild)
  // Fail closed. configRead is false when the settings read failed or arrived with no minimum build, and the
  // baked floor then decides, so an old build cannot slip through on a network failure.
  if (configRead === false) return build < MIN_SUPPORTED_FALLBACK ? 'mandatory' : 'none'
  const remoteBuild = Number(remote?.build || cfg.latestBuild || 0)
  const minSupported = Number(cfg.minSupportedBuild || 0)
  if (minSupported && Number(currentBuild) < minSupported) return 'mandatory'
  if (!remoteBuild || remoteBuild <= Number(currentBuild)) return 'none'
  if (cfg.updateMode === 'mandatory') return 'mandatory'
  if (cfg.updateMode === 'silent') return 'none'
  if (Number(dismissedBuild) >= remoteBuild) return 'none'
  return 'optional'
}

// What the admin's preview should show for the values currently in the form. An empty preview build means
// one build behind the published one, which is the assumption the screen used to hardcode without saying so.
export function releasePreview({ latestBuild, minSupportedBuild, updateMode, previewBuild } = {}) {
  const currentBuild = previewBuild === '' || previewBuild === null || previewBuild === undefined
    ? Math.max(0, Number(latestBuild || 0) - 1)
    : Number(previewBuild || 0)
  const minimum = Number(minSupportedBuild || 0)
  return { currentBuild, minSupportedBuild: minimum, result: decideUpdateUi({ currentBuild, remote: { build: Number(latestBuild || 0) }, cfg: { updateMode, minSupportedBuild: minimum } }) }
}

// The build the user was already offered (accepted or dismissed). A strictly newer build clears it,
// so the same version is never offered twice and the next real release is.
export function settleOfferedBuild(stored, remoteBuild) {
  const s = Number(stored || 0), r = Number(remoteBuild || 0)
  return r > s ? 0 : s
}

// "What's new" shows once per build, only after an actual update (not on a fresh install).
export function shouldShowWhatsNew({ currentBuild, lastSeenBuild, cfg = {} }) {
  if (cfg.showWhatsNew === false) return false
  const last = Number(lastSeenBuild || 0)
  return last > 0 && last < Number(currentBuild)
}

export function releaseNotes(cfg = {}, remote = {}, lang = 'ar') {
  const raw = (lang === 'en' ? cfg.releaseNotesEn : cfg.releaseNotesAr) || cfg.releaseNotesAr || remote?.notes || APP_RELEASE_NOTES || ''
  const list = Array.isArray(raw) ? raw : String(raw).split(/\n+/)
  return list.map(s => String(s).replace(/^[-•*]\s*/, '').trim()).filter(Boolean).slice(0, 8)
}
