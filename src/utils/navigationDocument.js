// The app's bottom tab bar, readable from settings/navigation so a tab can be reordered, renamed or hidden without a
// release. The code list stays the floor: no document, a failed read, or a document that would break navigation all end
// at the five tabs the app ships with. A navigation document may never remove «home» and may never name a tab the app
// does not have, because a tab bar with no way home is not a preference, it is a broken app.
export const NAVIGATION_TABS = Object.freeze(['home', 'services', 'transit', 'worship', 'profile'])

/** {tabs:[ids]} when the document is usable, null when it is not. Anything doubtful falls to the code list. */
export function normalizeNavigationDocument(value) {
  if (!value || typeof value !== 'object') return null
  const rows = Array.isArray(value.tabs) ? value.tabs : null
  if (!rows || rows.length < 2 || rows.length > NAVIGATION_TABS.length) return null
  const ids = []
  for (const row of rows) {
    const id = typeof row === 'string' ? row : row && typeof row === 'object' ? row.id : ''
    if (!NAVIGATION_TABS.includes(id)) return null
    if (ids.includes(id)) return null
    ids.push(id)
  }
  if (!ids.includes('home')) return null
  return { tabs: ids }
}

/** The tab ids the app renders: the document's order when it is usable, the code order otherwise, filtered by visible(). */
export function appTabIds(documentValue, isVisible = () => true) {
  const normalized = normalizeNavigationDocument(documentValue)
  const ids = normalized ? normalized.tabs : NAVIGATION_TABS
  const shown = ids.filter(id => id === 'home' || isVisible(id))
  // The bar always keeps a way home, whatever the filters say.
  return shown.includes('home') ? shown : ['home', ...shown]
}
