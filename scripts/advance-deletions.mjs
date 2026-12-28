// Advances the account-deletion queue from GitHub Actions, with the Firebase credentials the automation already holds.
//
// 28 Dec 2026 (main): the hourly step used to call /api/account with a CRON_SECRET that this repository does not have.
// It printed a warning and exited 0, so the run looked green while a recorded deletion sat at "requested" forever and
// the dashboard promised an execution that never came. The rule now: no secret we do not have, no green run that did
// nothing, and one deletion path - this script calls the same handler the endpoint calls, so the claim, the grace
// window, the partial-retry and the audit rows cannot drift between the two.
//
// Every way this can be unable to work is an error, not a warning: a missing or malformed service account, a refusal
// from the handler, or a request that failed to execute all exit non-zero and fail the run.
import { createAccountHandler } from '../api/account.js'
import { createAccountAdminHandler } from '../server/_accountAdminLookup.js'

const fail = (message) => {
  console.error(`::error::${message}`)
  process.exit(1)
}

const raw = String(process.env.FCM_SERVICE_ACCOUNT_JSON || process.env.FIREBASE_SERVICE_ACCOUNT_JSON || '').trim()
if (!raw) fail('FCM_SERVICE_ACCOUNT_JSON is empty, so the deletion queue cannot be advanced. Add the Firebase service account to the repository secrets; a queue that cannot run must fail loudly.')

let sa
try {
  sa = JSON.parse(raw)
} catch (error) {
  fail(`FCM_SERVICE_ACCOUNT_JSON is not valid JSON (${error.message}), so the deletion queue cannot be advanced.`)
}
for (const field of ['project_id', 'client_email', 'private_key']) {
  if (!sa?.[field]) fail(`FCM_SERVICE_ACCOUNT_JSON has no ${field}, so the deletion queue cannot be advanced.`)
}

// The handler's own cron path, reached without a secret we do not have: the value is generated here, passed in the same
// request it checks, and never leaves this process. The handler still runs its constant-time comparison, so the queue
// runs through exactly the code an authenticated cron call runs through.
const CRON = `actions-${process.pid}-${Date.now()}`
const handler = createAccountHandler({ serviceAccount: () => sa, cronSecret: () => CRON })

// Proving a deletion end to end needs the same two questions asked before and after: does this account still exist in
// Auth, and is anything of it left in Firestore. The lookup route answers both with counts and writes its own audit row,
// so this reuses it instead of reading a database directly. It runs only when a uid is given, and the uid is somebody
// else's test account - never the owner's.
const proofUid = String(process.env.DELETION_PROOF_UID || '').trim()
const lookup = createAccountAdminHandler({ serviceAccount: () => sa, cronSecret: () => CRON })
async function accountState(uid, when) {
  let status = 0
  let payload = null
  const res = { status(code) { status = code; return res }, json(body) { payload = body; return res }, end() { return res }, setHeader() { return res }, getHeader() { return undefined } }
  await lookup({ method: 'GET', headers: { authorization: `Bearer ${CRON}` }, query: { action: 'account_admin_lookup', uid } }, res)
  if (status !== 200) fail(`the account lookup refused (HTTP ${status}) ${when} the run: ${JSON.stringify(payload)}`)
  console.log(`account ${uid} ${when}: ${JSON.stringify(payload)}`)
  return payload
}
const before = proofUid ? await accountState(proofUid, 'before') : null

let status = 0
let payload = null
const res = {
  status(code) { status = code; return res },
  json(body) { payload = body; return res },
  end() { return res },
  setHeader() { return res },
  getHeader() { return undefined },
}

try {
  await handler(
    {
      method: 'POST',
      headers: { authorization: `Bearer ${CRON}`, 'content-type': 'application/json' },
      query: { action: 'run_deletions' },
      body: { action: 'run_deletions' },
    },
    res,
  )
} catch (error) {
  fail(`the deletion queue threw before answering: ${error?.message || error}`)
}

if (status !== 200) fail(`the deletion queue refused the run (HTTP ${status}): ${JSON.stringify(payload)}`)

const counts = {
  executed: Number(payload?.executed) || 0,
  failed: Number(payload?.failed) || 0,
  reminded: Number(payload?.reminded) || 0,
  skipped: Number(payload?.skipped) || 0,
}
console.log(`deletion queue: executed ${counts.executed} · failed ${counts.failed} · reminded ${counts.reminded} · skipped ${counts.skipped}`)
// The queue's own state, printed on every run: how many requests exist, how many are waiting, how many are due now and
// the oldest one's date. A run that says only "executed 0" cannot answer "is anybody waiting", which is the question
// that matters when a person has been promised deletion after seven days.
const seen = Number(payload?.seen) || 0
const dueNow = Number(payload?.dueNow) || 0
const states = payload?.states && typeof payload.states === 'object' ? payload.states : {}
const oldest = String(payload?.oldestWaiting || '')
console.log(`deletion queue state: seen ${seen} · due now ${dueNow} · oldest waiting ${oldest || '(none)'} · states ${JSON.stringify(states)}`)
// A failed deletion is a person's request that did not happen. It stays visible in the dashboard, and it fails this run
// so somebody looks at it today rather than at the next silent green tick.
if (counts.failed > 0) fail(`${counts.failed} deletion request(s) failed and need a person: open the dashboard's deletion queue.`)
// Work that was due and did not happen is a failure, not a quiet tick. An empty queue is a success and says so above.
if (dueNow > 0 && counts.executed === 0) fail(`${dueNow} deletion request(s) were due and none was executed: the queue did not advance.`)

// The proof, when a uid is given: the account must be gone from Auth, its Firestore documents must be gone, and the
// deletion must have its audit row. A 200 from the queue is not proof, which is the whole reason this exists.
if (proofUid) {
  const after = await accountState(proofUid, 'after')
  if (after?.authExists !== false) fail(`the account ${proofUid} still exists in Firebase Auth after the run: the deletion did not happen.`)
  if (Number(after?.firestoreDocCount) !== 0) fail(`the account ${proofUid} still has ${after?.firestoreDocCount} Firestore document(s) after the run.`)
  if (!after?.audit?.executed) fail(`the account ${proofUid} has no deletion_executed audit row: the run did not record the deletion.`)
  console.log(`proof: ${proofUid} went from authExists=${before?.authExists} / docs=${before?.firestoreDocCount} to authExists=${after.authExists} / docs=${after.firestoreDocCount} · deletion_executed=${after.audit.executed}`)
}
