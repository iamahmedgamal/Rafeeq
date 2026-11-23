import {communityNoticeTarget} from './communityNotifications.js'
import { LIVE_SECTION_IDS } from './liveControl.js'

const WEB_HOSTS = new Set(['eg.rafeeq.app', 'rafeeq.app', 'www.rafeeq.app', 'rafeeq-eg.vercel.app'])
const TABS = new Set(['home', 'support', ...LIVE_SECTION_IDS])
const WORSHIP = new Set(['prayers', 'quran', 'adhkar', 'tasbih', 'radio'])

export function parseAppDeepLink(value) {
  try {
    const url = new URL(value)
    const native = url.protocol === 'eg.rafeeq.app:' && url.host === 'open' && ['', '/'].includes(url.pathname)
    const web = url.protocol === 'https:' && WEB_HOSTS.has(url.host) && url.pathname === '/'
    if ((!native && !web) || url.username || url.password) return null
    const targetTab = url.searchParams.get('tab')
    if (!TABS.has(targetTab)) return null
    if(targetTab==='community'){const target=communityNoticeTarget({postId:url.searchParams.get('post'),commentId:url.searchParams.get('comment')});if(target)return {targetTab,...target}}
    const cardId=url.searchParams.get('card')
    if(targetTab==='cards'&&/^[a-z0-9_-]{1,40}$/.test(cardId||''))return {targetTab,cardId}
    const sub = url.searchParams.get('sub')
    return targetTab === 'worship' && WORSHIP.has(sub) ? { targetTab, worshipIntent:{sub} } : {targetTab}
  } catch { return null }
}
