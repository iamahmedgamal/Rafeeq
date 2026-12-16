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
  if (!sa) return res.status(503).json({ error: 'خدمة المنح مش متاحة.' })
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
    commit: async writes => {
      const response = await fetcher(`${base}:commit`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          writes: writes.map(write => ({
            update: { name: `${base}/${write.path}`, fields: toFields(write.value) }
          }))
        })
      })
      return !!(response && response.ok)
    }
  })
  if (!result.ok) return res.status(result.status).json({ error: result.error })
  return res.status(200).json({ ok: true, grant: result.grant, audit: result.audit })
}

// A small Firestore value encoder for the flat rows this endpoint writes: strings, booleans and the note field.
const toFields = value => Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([key, v]) => {
  if (typeof v === 'boolean') return [key, { booleanValue: v }]
  return [key, { stringValue: String(v) }]
}))
