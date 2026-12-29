// One record per scheduled job, written where the dashboard already reads them.
//
// 29 Dec 2026 (main, on Ahmed's rule): a guard nobody can see is a dead guard. The dashboard reads `automationRuns` in
// Firestore, so a job that stops running stops adding rows and its last success becomes visibly old. That only works if
// every scheduled job writes the same row - this module is that one write, and nothing else here is a second source of
// truth.
//
// It never throws: the caller has already decided what the run's own verdict is, and losing the run record must not
// turn a green run red. It does print `::error::` when the record could not be written, because a run that cannot say
// it happened is exactly the silent state this exists to end.
import { getGoogleAccessToken, toFsDoc } from '../server/_firebaseAdmin.js'

export async function recordRun({ jobId, status, processedCount = 0, durationMs = 0, summary = {} }) {
  const raw = String(process.env.FCM_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim()
  if (!raw) {
    console.error(`::error::${jobId}: FCM_SERVICE_ACCOUNT_JSON is empty, so this run was not recorded anywhere. The dashboard will show the job as stale until it is.`)
    return false
  }
  let sa
  try {
    sa = JSON.parse(raw)
  } catch (error) {
    console.error(`::error::${jobId}: FCM_SERVICE_ACCOUNT_JSON is not valid JSON (${error?.message || error}), so this run was not recorded.`)
    return false
  }
  if (!sa?.project_id) {
    console.error(`::error::${jobId}: FCM_SERVICE_ACCOUNT_JSON has no project_id, so this run was not recorded.`)
    return false
  }
  try {
    const token = await getGoogleAccessToken(sa, ['https://www.googleapis.com/auth/datastore'])
    const url = `https://firestore.googleapis.com/v1/projects/${sa.project_id}/databases/(default)/documents/automationRuns`
    const fields = toFsDoc({
      jobId,
      status,
      durationMs,
      processedCount,
      summary,
      executedAt: new Date().toISOString(),
      triggeredBy: 'github-actions',
    })
    const response = await fetch(url, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ fields }),
    })
    if (!response.ok) {
      const body = await response.text()
      console.error(`::error::${jobId}: the run record was refused (HTTP ${response.status}): ${body.slice(0, 300)}`)
      return false
    }
    return true
  } catch (error) {
    console.error(`::error::${jobId}: the run record could not be written (${error?.message || error}).`)
    return false
  }
}
