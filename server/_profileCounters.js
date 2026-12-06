import { computeEarnedBadges } from '../src/utils/communityProfile.js'

// Admin correction of the three denormalized profile counters. Every other writer of these fields
// (api/community.js, server/_filterReview.js) only increments them, so a correction needs its own
// explicit, audited path. The caller states the exact target values and a written reason; nothing
// here decides what the right number is.
const COUNTERS = ['postsCount', 'commentsCount', 'likesReceived']

export function profileCounterPatch({ current, next, reason, actor }) {
  const wanted = Object.keys(next || {})
  if (!wanted.length) throw new Error('حدد على الأقل عدّاد واحد للتصحيح')
  for (const field of wanted) if (!COUNTERS.includes(field)) throw new Error('الحقل «' + field + '» مش من العدّادات المسموح تصحيحها')
  const cleaned = String(reason || '').trim()
  if (cleaned.length < 3) throw new Error('سبب التصحيح مطلوب')
  if (cleaned.length > 200) throw new Error('السبب أطول من200 حرف')
  const fields = {}, before = {}, after = {}
  for (const field of wanted) {
    const value = next[field]
    if (!Number.isInteger(value) || value < 0 || value > 1e6) throw new Error('قيمة العدّاد لازم تكون عدد صحيح من0')
    const previous = Number(current?.[field]) || 0
    if (value === previous) continue
    fields[field] = value
    before[field] = previous
    after[field] = value
  }
  if (!Object.keys(fields).length) throw new Error('مفيش تغيير في العدّادات')
  // The badges are earned from the same stats, so correcting the counters without them would leave a
  // card reading zero posts with a first-post badge. Manual badges are kept by computeEarnedBadges.
  const nextBadges = computeEarnedBadges({ ...(current || {}), ...fields })
  const currentBadges = Array.isArray(current?.badges) ? current.badges : []
  if (JSON.stringify(nextBadges) !== JSON.stringify(currentBadges)) {
    fields.badges = nextBadges
    before.badges = currentBadges
    after.badges = nextBadges
  }
  return { fields, audit: { action: 'admin_profile_counters', actor, reason: cleaned, before, after } }
}
