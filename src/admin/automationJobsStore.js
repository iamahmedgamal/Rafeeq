// The automation jobs' on/off flags live in settings/automationJobs, so every admin machine reads the same state.
// The copy under rfq_admin_auto_jobs in localStorage is an optimistic cache: it can only show what this browser last
// saw. A job that looks off while it is on is worse than a job that looks unknown, so the screen stops claiming a
// state once the server read fails.
export const AUTOMATION_JOBS_CACHE_KEY = 'rfq_admin_auto_jobs'

// A stored row is trusted only when it is an object; a missing enabled flag means on, which is the default the
// screen has always shown for a job nobody switched off.
export function jobsMapFrom(data) {
  const jobs = data && typeof data === 'object' ? data.jobs : null
  if (!jobs || typeof jobs !== 'object' || Array.isArray(jobs)) return null
  const out = {}
  for (const [id, row] of Object.entries(jobs)) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue
    out[id] = { ...row, enabled: row.enabled !== false }
  }
  return out
}

export function jobsPayload(state) {
  return { jobs: state && typeof state === 'object' && !Array.isArray(state) ? state : {} }
}

// Ready and empty both mean the server answered: empty is a document with no stored flags, where every job is on.
export function jobsKnown(state) {
  return state === 'ready' || state === 'empty'
}
