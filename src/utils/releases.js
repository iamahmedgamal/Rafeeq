import { APP_RELEASE_NOTES } from './updater.js'
// Decides how an update is presented. Controlled from the dashboard (settings/app):
//   updateMode: 'optional' (default) | 'mandatory' | 'silent'
//   minSupportedBuild: builds below this are forced to update even when updateMode is optional
//   showWhatsNew: show a one-time "What's new" sheet after the user updates
//   releaseNotesAr / releaseNotesEn: text for that sheet (falls back to version.json notes)

export function decideUpdateUi({ currentBuild, remote, cfg = {}, dismissedBuild = 0 }) {
  const remoteBuild = Number(remote?.build || cfg.latestBuild || 0)
  const minSupported = Number(cfg.minSupportedBuild || 0)
  if (minSupported && Number(currentBuild) < minSupported) return 'mandatory'
  if (!remoteBuild || remoteBuild <= Number(currentBuild)) return 'none'
  if (cfg.updateMode === 'mandatory') return 'mandatory'
  if (cfg.updateMode === 'silent') return 'none'
  if (Number(dismissedBuild) >= remoteBuild) return 'none'
  return 'optional'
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
