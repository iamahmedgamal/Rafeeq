// Hostnames (without .pages.dev) of the private dashboard project. The same full build is served there,
// but the root opens the admin dashboard and the API is the main site's. Renaming = edit this list.
export const PANEL_HOST_NAMES = ['rafeeq-panel', 'ijimmy']
export const PANEL_ORIGINS = PANEL_HOST_NAMES.map(n => `https://${n}.pages.dev`)
export function isPanelHost(hostname) {
  const h = String(hostname || '').toLowerCase()
  return PANEL_HOST_NAMES.some(n => h === `${n}.pages.dev` || (h.endsWith(`.${n}.pages.dev`) && h.split('.').length === 4))
}
