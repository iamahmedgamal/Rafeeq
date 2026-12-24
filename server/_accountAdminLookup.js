// GET /api/account?action=account_admin_lookup&uid=<uid> — is this account gone, and is anything of it left?
//
// It lives in a server module rather than its own api/ file because the plan allows at most twelve serverless functions
// and the thirteenth is refused at build time; the URL carries the action instead.
//
// The deletion queue being empty and the cron having run are not proof that an account left Firebase Auth, and the
// dashboard had no way to ask about one uid (account deletion review, 23 Dec 2026). This route answers that question and
// nothing else: three counts, no documents, one key.
//
// The three rules it holds to (owner, 24 Dec 2026):
//   1. The admin key only — not a user token, not any staff permission. Asking whether a person still exists is not
//      something every staff member gets to do.
//   2. Every call writes an audit row first: who asked, when, about which uid, before any answer goes back.
//   3. Counts, never contents: authExists, firestoreDocCount, and which of the three deletion audit rows exist.
import { randomUUID } from 'node:crypto'
import { getGoogleAccessToken, getServiceAccount, isSafeId, partialUpdateWrite, serverError, toFsDoc } from '../server/_firebaseAdmin.js'
import { secretMatchReason } from '../server/_statsSnapshot.js'
import { accountRef, executeDeletion } from '../api/account.js'

const AUTH_SCOPES = ['https://www.googleapis.com/auth/identitytoolkit', 'https://www.googleapis.com/auth/cloud-platform']
const DELETION_ACTIONS = ['deletion_requested', 'deletion_executing', 'deletion_executed']

// The identity the auth lookup answers about. A user who is gone is the goal state after a deletion, so "no user" is an
// answer and not an error; a refused lookup is an error, because it says nothing about the person.
async function authExists({ sa, uid, token, fetcher }) {
  const r = await fetcher(`https://identitytoolkit.googleapis.com/v1/projects/${sa.project_id}/accounts:lookup`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ localId: [uid] })
  })
  if (!r.ok) throw new Error(`auth_lookup_failed_${r.status}`)
  const body = await r.json().catch(() => ({}))
  return Array.isArray(body.users) && body.users.length > 0
}

// Which of the three deletion rows exist for this uid. The rows carry a 16-char hash of the uid and never the uid itself,
// so the lookup hashes the uid it was given and matches on that (accountRef, 24 Dec 2026).
async function deletionAudit({ sa, ref, token, fetcher }) {
  const root = `projects/${sa.project_id}/databases/(default)/documents`
  const r = await fetcher(`https://firestore.googleapis.com/v1/${root}:runQuery`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'auditLog' }], where: { fieldFilter: { field: { fieldPath: 'ref' }, op: 'EQUAL', value: { stringValue: ref } } }, limit: 20 } })
  })
  if (!r.ok) throw new Error(`audit_read_failed_${r.status}`)
  const rows = await r.json().catch(() => [])
  const seen = new Set()
  for (const entry of Array.isArray(rows) ? rows : []) {
    const action = entry?.document?.fields?.action?.stringValue
    if (action && DELETION_ACTIONS.includes(action)) seen.add(action)
  }
  return { requested: seen.has('deletion_requested'), executing: seen.has('deletion_executing'), executed: seen.has('deletion_executed') }
}

export function createAccountAdminHandler({ fetcher = globalThis.fetch, serviceAccount = getServiceAccount, accessToken = getGoogleAccessToken, cronSecret = () => process.env.CRON_SECRET, nowFn = () => new Date(), planDeletion = executeDeletion } = {}) {
  return async function handler(req, res) {
    if (req.method !== 'GET') return res.status(405).json({ code: 'method_not_allowed' })
    const reason = secretMatchReason(req.headers?.authorization || req.headers?.Authorization, cronSecret())
    if (reason !== 'ok') {
      // The reason names the state of our own configuration, never the secret (secretMatchReason).
      const status = reason === 'secret_missing' || reason === 'secret_short' ? 503 : 401
      return res.status(status).json({ code: 'cron_' + reason })
    }
    const uid = String(req.query?.uid || '').trim()
    if (!isSafeId(uid)) return res.status(400).json({ code: 'invalid_uid' })
    const sa = serviceAccount()
    if (!sa) return res.status(503).json({ code: 'service_unavailable' })
    const now = nowFn()
    const nowIso = now.toISOString()
    const root = `projects/${sa.project_id}/databases/(default)/documents`
    let token
    try { token = await accessToken(sa, ['https://www.googleapis.com/auth/datastore', ...AUTH_SCOPES]) } catch { return res.status(503).json({ code: 'service_unavailable' }) }

    // Rule 2: the row goes in before any answer, so a call that fails afterwards is still on the record.
    try {
      const audit = await fetcher(`https://firestore.googleapis.com/v1/${root}:commit`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ writes: [partialUpdateWrite(`${root}/auditLog/${randomUUID()}`, {
          action: 'account_lookup', by: 'account-admin', target: uid, at: nowIso
        }, { exists: false })] })
      })
      if (!audit.ok) return res.status(503).json({ code: 'audit_unavailable' })
    } catch { return res.status(503).json({ code: 'audit_unavailable' }) }

    try {
      const ref = accountRef(uid)
      const [exists, planned, audit] = await Promise.all([
        authExists({ sa, uid, token, fetcher }),
        planDeletion({ sa, uid, email: '', fetcher, accessToken: async () => token, nowFn: () => now, plan: true }),
        deletionAudit({ sa, ref, token, fetcher })
      ])
      return res.status(200).json({ authExists: exists, firestoreDocCount: (planned.names || []).length, audit })
    } catch (e) {
      return serverError(res, e)
    }
  }
}
