import { requireStaff } from './_auth.js'
import { getGoogleAccessToken, getServiceAccount } from './_firebaseAdmin.js'
import { readOwnerGrant } from './_ownerGrants.js'
import { runOwnerGrant } from './_ownerGrantEndpoint.js'

// The HTTP face of an owner grant. Everything the decision needs is already in runOwnerGrant; this only turns a
// request into its inputs and a result into a status. The actor is the verified session email, and the grant read
// and the commit both use the service account so the write is one transaction the client cannot split.
export async function handleOwnerGrant(req, res, { requireStaffFn = requireStaff, serviceAccount = getServiceAccount, accessToken = getGoogleAccessToken, fetcher = globalThis.fetch } = {}) {
  const staff = await requireStaffFn(req)
  if (!staff.ok) return res.status(staff.status).json({ error: staff.error })
  const sa = serviceAccount()
  if (!sa) return res.status(503).json({ error: 'خدمة المنح مش متاحة.', code: 'owner_grant_unavailable' })
  const root = `projects/${sa.project_id}/databases/(default)/documents`
  const base = 'https://firestore.googleapis.com/v1/' + root
  const token = await accessToken(sa, ['https://www.googleapis.com/auth/datastore'])
  const headers = { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }
  const result = await runOwnerGrant({
    action: req.body?.action,
    target: req.body?.email,
    actor: staff.email,
    note: typeof req.body?.note === 'string' ? req.body.note : '',
    at: new Date().toISOString(),
    readGrant: email => readOwnerGrant(email, { base, headers, fetcher }),
    // The commit's own answer is kept, not flattened to a boolean: when Firestore refuses, the status and its
    // message are the only way to tell a missing permission from a malformed write. No key material and no
    // token ever leaves this function - only the upstream status and the message Firestore printed.
    commit: async writes => {
      const response = await fetcher(`${base}:commit`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          writes: writes.map(write => ({
            // The document name is a resource path (projects/...), not the request URL: a URL here is
            // rejected with INVALID_ARGUMENT 'lacks "projects" at index 0' and nothing is written.
            update: { name: `${root}/${write.path}`, fields: toFields(write.value) },
            // A write that carries a precondition is refused by Firestore when the document moved under it, and
            // that refusal is the whole race guard: it must reach the commit body, not stay in the planner.
            ...(write.currentDocument ? { currentDocument: write.currentDocument } : {})
          }))
        })
      })
      const ok = !!(response && response.ok)
      if (ok) return { ok: true, status: response.status || 200, message: null }
      let message = null
      try { message = String(await response.text()).replace(/[^\x20-\x7E\u0600-\u06FF]+/g, ' ').slice(0, 300) } catch {}
      console.error('owner_grant_commit_failed', response && response.status, message)
      return { ok: false, status: (response && response.status) || 0, message }
    }
  })
  if (!result.ok) return res.status(result.status).json({ error: result.error, ...(result.commit ? { commit: result.commit } : {}) })
  return res.status(200).json({ ok: true, grant: result.grant, audit: result.audit })
}

// A small Firestore value encoder for the flat rows this endpoint writes: strings, booleans and the note field.
const toFields = value => Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([key, v]) => {
  if (typeof v === 'boolean') return [key, { booleanValue: v }]
  return [key, { stringValue: String(v) }]
}))
