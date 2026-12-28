// Hostnames (without .pages.dev) of the private dashboard project. The same full build is served there,
// but the root opens the admin dashboard and the API is the main site's. Renaming = edit this list.
// 28 Dec 2026: a source change here forces a fresh Pages deployment, which is the only way a Cloudflare Pages
// environment variable is read again after it is edited in the dashboard.
export const PANEL_HOST_NAMES = ['rafeeq-panel', 'ijimmy']
export const PANEL_ORIGINS = PANEL_HOST_NAMES.map(n => `https://${n}.pages.dev`)
export function isPanelHost(hostname) {
  const h = String(hostname || '').toLowerCase()
  return PANEL_HOST_NAMES.some(n => h === `${n}.pages.dev` || (h.endsWith(`.${n}.pages.dev`) && h.split('.').length === 4))
}

// The one place that decides whether the console opens. A panel host opens it at the root; the hash '#admin'
// opens it on a local build so a developer can reach it, and on nothing else: on the public site it would open a
// console the write guard refuses, and a refused console reads as a broken one. Those visits get a signpost instead.
export const PANEL_OFFICIAL_ORIGIN = 'https://ijimmy.pages.dev'

export function adminGate({ hash = '', hostname = '', playBuild = false, adminPreview = false, localHost = false } = {}) {
  const panel = isPanelHost(hostname)
  const wantsAdmin = !playBuild && (hash === '#admin' || (panel && !adminPreview))
  if (!wantsAdmin) return 'app'
  if (panel || localHost) return 'console'
  return 'wrong-host'
}
