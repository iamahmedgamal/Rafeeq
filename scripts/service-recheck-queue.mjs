// Prints the services that most need a source re-check, oldest first.
// Usage: node scripts/service-recheck-queue.mjs [count=5]
// Rule for whoever re-checks: fetch the service's source URL, compare the fields, and only then
// set checkedAt (today) and checkedFields. Never bump checkedAt without a real source fetch.
import { BUILTIN } from '../src/data/services.js'
import { serviceReviewStatus } from '../src/admin/serviceReviewStatus.js'

export function recheckQueue(services = BUILTIN, count = 5, now = Date.now()) {
  return services
    .map((s, i) => ({ s, i, st: serviceReviewStatus(s, now) }))
    .sort((a, b) => b.st.days - a.st.days || a.i - b.i)
    .slice(0, Math.max(1, count))
    .map(({ s, st }) => ({ id: s.id, name: s.name, state: st.state, checkedAt: st.date, daysSinceCheck: st.days === 9999 ? null : st.days, sourceUrl: s.sourceUrl || null, checkedFields: st.checkedFields }))
}

if (import.meta.url === `file://${process.argv[1]}`) {
  console.log(JSON.stringify(recheckQueue(BUILTIN, Number(process.argv[2]) || 5), null, 2))
}
