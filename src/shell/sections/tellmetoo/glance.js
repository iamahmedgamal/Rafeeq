// What the page of all the apps shows for TellMeToo: what waits for a decision, and the last seven days. It asks
// TellMeToo's own server, with the same rights as its own desk.
import { counted } from '../../ui/words.js'
import { apiOrigin, createDesk, explain } from './api.js'

export function waitingIn(summary, can = () => true) {
  const { reports, held, pics, support, crashes } = summary
  const rows = []
  const minor = reports?.minor || 0
  const add = (right, n, forms, to, urgent) => { if (n > 0 && can(right)) rows.push({ id: to + (urgent ? '-urgent' : '') + forms[3], n, text: counted(n, forms), go: { hash: to }, urgent }) }
  add('safety', minor, ['بلاغ فيه خطر على طفل', 'بلاغين فيهم خطر على طفل', 'بلاغات فيها خطر على طفل', 'بلاغ فيه خطر على طفل'], 'reports', true)
  add('safety', (reports?.open || 0) - minor, ['بلاغ مستني قرار', 'بلاغين مستنيين قرار', 'بلاغات مستنية قرار', 'بلاغ مستني قرار'], 'reports')
  add('safety', held?.open, ['رسالة مستنية مراجعة', 'رسالتين مستنيين مراجعة', 'رسايل مستنية مراجعة', 'رسالة مستنية مراجعة'], 'held')
  add('safety', pics?.open, ['صورة مستنية مراجعة', 'صورتين مستنيين مراجعة', 'صور مستنية مراجعة', 'صورة مستنية مراجعة'], 'held')
  add('support', support?.open, ['حد مستني رد من الدعم', 'اتنين مستنيين رد من الدعم', 'مستنيين رد من الدعم', 'مستني رد من الدعم'], 'support')
  add('app', crashes?.open, ['عطل في التطبيق', 'عطلين في التطبيق', 'أعطال في التطبيق', 'عطل في التطبيق'], 'crashes')
  return rows
}

export async function read({ getToken }) {
  const desk = createDesk({ origin: apiOrigin, getToken, readOnly: true })
  let summary
  try { summary = await desk.summary() } catch (problem) { return { failed: explain(problem) } }
  const list = summary.me?.can
  const can = right => !list || list.includes(right)
  const week = can('numbers') ? await desk.overview(7).catch(() => null) : null
  return {
    waiting: waitingIn(summary, can),
    period: 'آخر 7 أيام',
    numbers: week ? [
      { label: 'حسابات جديدة', n: week.total.accounts },
      { label: 'رسايل', n: week.total.messages },
      { label: 'ردود', n: week.total.replies },
    ] : [],
  }
}
