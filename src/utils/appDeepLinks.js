const WEB_HOSTS = new Set(['eg.rafeeq.app', 'rafeeq.app', 'www.rafeeq.app', 'rafeeq-eg.vercel.app'])
const TABS = new Set(['home', 'services', 'schools', 'transit', 'family', 'worship', 'bills', 'vault', 'community', 'abroad', 'emergency', 'inbox', 'support', 'suggest', 'profile'])
const WORSHIP = new Set(['prayers', 'quran', 'adhkar', 'tasbih', 'radio'])

export function parseAppDeepLink(value) {
  try {
    const url = new URL(value)
    const native = url.protocol === 'eg.rafeeq.app:' && url.host === 'open' && ['', '/'].includes(url.pathname)
    const web = url.protocol === 'https:' && WEB_HOSTS.has(url.host) && url.pathname === '/'
    if ((!native && !web) || url.username || url.password) return null
    const targetTab = url.searchParams.get('tab')
    if (!TABS.has(targetTab)) return null
    const sub = url.searchParams.get('sub')
    return targetTab === 'worship' && WORSHIP.has(sub) ? { targetTab, worshipIntent:{sub} } : {targetTab}
  } catch { return null }
}
