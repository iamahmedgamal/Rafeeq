import { LIVE_SECTION_IDS } from './liveControl.js'
import { SITE_HOST } from '../site/siteOrigin.js'

// Canonical site host plus the old Vercel host, so links shared before the cutover keep working.
const WEB_HOSTS = new Set(['eg.rafeeq.app', 'rafeeq.app', 'www.rafeeq.app', 'rafeeq-eg.vercel.app', SITE_HOST].filter(Boolean))
const TABS = new Set(['home', 'support', ...LIVE_SECTION_IDS])
const WORSHIP = new Set(['prayers', 'quran', 'adhkar', 'tasbih', 'radio'])

export function parseAppDeepLink(value) {
  try {
    const url = new URL(value)
    const native = url.protocol === 'eg.rafeeq.app:' && url.host === 'open' && ['', '/'].includes(url.pathname)
    const web = url.protocol === 'https:' && WEB_HOSTS.has(url.host) && url.pathname === '/'
    if ((!native && !web) || url.username || url.password) return null
    return deepLinkRouteFromParams(url.searchParams)
  } catch { return null }
}

// Same intent parser for native links and for ?tab=...&sub=... opened in a browser (host is not checked there).
export function deepLinkRouteFromParams(params) {
  const targetTab = params.get('tab')
  if (!TABS.has(targetTab)) return null
  const cardId = params.get('card')
  if (targetTab === 'cards' && /^[a-z0-9_-]{1,40}$/.test(cardId || '')) return { targetTab, cardId }
  const sub = params.get('sub')
  if (targetTab === 'expenses') return { targetTab, billsSub: 'expenses', expenseAdd: params.get('add') === '1' }
  if (targetTab === 'bills' && sub === 'expenses') return { targetTab: 'expenses', billsSub: 'expenses', expenseAdd: params.get('add') === '1' }
  return targetTab === 'worship' && WORSHIP.has(sub) ? { targetTab, worshipIntent: { sub } } : { targetTab }
}
