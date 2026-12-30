// What the page of all the apps shows for Rafeeq: the queues the console's own home counts, asked with one count query
// each, and the totals its server already keeps. A queue this person cannot open is never asked about.
import { collection, getCountFromServer, query, where } from 'firebase/firestore'
import { db } from '../../../firebase'
import { can } from '../../../adminAuth'
import { canUseCommunityAdmin } from '../../../utils/communityAdminAccess'
import { adminApi } from '../../../admin/api'
import { REVIEW_STATES } from '../../../admin/paymentMetrics'
import { parseSummary, SUMMARY_ENDPOINT } from '../../../admin/summaryModel'
import { counted } from '../../ui/words'

const QUEUES = [
  { tab: 'promos', from: 'paymentRequests', where: ['status', 'in', REVIEW_STATES], may: s => can(s, 'settings') || can(s, 'payments'), forms: ['طلب دفع مستني مراجعة', 'طلبين دفع مستنيين مراجعة', 'طلبات دفع مستنية مراجعة', 'طلب دفع مستني مراجعة'] },
  { tab: 'tickets', from: 'tickets', where: ['status', '==', 'open'], may: s => can(s, 'tickets'), forms: ['تذكرة دعم مفتوحة', 'تذكرتين دعم مفتوحين', 'تذاكر دعم مفتوحة', 'تذكرة دعم مفتوحة'] },
  { tab: 'community', from: 'communityReports', where: ['status', '==', 'open'], may: s => canUseCommunityAdmin(s), forms: ['بلاغ في المجتمع', 'بلاغين في المجتمع', 'بلاغات في المجتمع', 'بلاغ في المجتمع'] },
  { tab: 'suggestions', from: 'suggestions', where: ['status', '==', 'pending'], may: s => can(s, 'catalog') || can(s, 'services'), forms: ['اقتراح من مستخدم', 'اقتراحين من المستخدمين', 'اقتراحات من المستخدمين', 'اقتراح من المستخدمين'] },
]

export async function read({ staff }) {
  const mine = QUEUES.filter(queue => queue.may(staff))
  const [counts, answer] = await Promise.all([
    Promise.all(mine.map(queue => getCountFromServer(query(collection(db, queue.from), where(...queue.where))).then(found => found.data().count, () => null))),
    adminApi(SUMMARY_ENDPOINT, { action: 'stats_summary' }),
  ])
  const summary = answer.ok ? parseSummary(answer) : null
  const week = summary?.series?.slice(-7)
  const unread = counts.filter(n => n === null).length
  return {
    waiting: mine.flatMap((queue, i) => (counts[i] > 0 ? [{ id: queue.tab, n: counts[i], text: counted(counts[i], queue.forms), go: { state: { rafeeqAdminTab: queue.tab } } }] : [])),
    // A queue nobody could count is not an empty queue, so the page says it instead of staying quiet.
    failed: unread ? (unread === mine.length ? 'مش عارفين نقرا اللي مستني في رفيق.' : 'فيه جزء من اللي مستني في رفيق ماتقراش.') : '',
    numbers: [
      { label: 'مستخدمين', n: summary?.usersTotal },
      { label: 'ثبّتوا التطبيق', n: summary?.installs },
      { label: 'أول مرة يفتحوه، آخر 7 أيام', n: week ? week.reduce((sum, day) => sum + day.firstOpens, 0) : null },
    ].filter(item => Number.isFinite(item.n)),
  }
}
