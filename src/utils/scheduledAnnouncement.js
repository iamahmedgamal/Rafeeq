// A scheduled announcement: the dashboard writes it now with a future scheduledForMs, and the app shows it when that
// time arrives. The inbox reader already hides a row until its time (App.jsx) and re-reads the copy at the next one
// (inboxAnnouncements.nextScheduledAt), so the only thing missing was a screen that could write a future value.
//
// What the schedule cannot promise: a push. The notification service has no queue, so a push sent now arrives now. A
// scheduled announcement is therefore in-app only, and the review screen says so instead of implying otherwise.

export const SCHEDULE_INPUT_ERROR = 'وقت الجدولة مش مقروء. اكتب تاريخ ووقت صحيحين.'

/** Read the dashboard's datetime-local value. Empty means send now; a time already past is also now, not an error. */
export function parseScheduledFor(value, now = Date.now()) {
  const raw = String(value ?? '').trim()
  if (!raw) return { ok: true, ms: 0 }
  const ms = Date.parse(raw)
  if (!Number.isFinite(ms)) return { ok: false, ms: 0, error: SCHEDULE_INPUT_ERROR }
  if (ms <= now) return { ok: true, ms: 0 }
  return { ok: true, ms }
}

/** The channel a plan actually uses: a future announcement is in-app only, because a push would fire immediately. */
export function announcementChannel(plan = {}, now = Date.now()) {
  const scheduledForMs = Number(plan.scheduledForMs) || 0
  if (scheduledForMs > now) return { scheduledForMs, push: false, kind: 'inbox' }
  return { scheduledForMs: 0, push: !!plan.push, kind: plan.kind || 'inbox' }
}

/** True when the row is still waiting for its time, which is what the app hides. */
export function announcementHiddenNow(scheduledForMs, now = Date.now()) {
  return (Number(scheduledForMs) || 0) > now
}
