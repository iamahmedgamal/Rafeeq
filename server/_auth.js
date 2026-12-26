import { getWebApiKey } from './_firebaseAdmin.js'
import { isOwnerEmail, readOwnerGrant } from './_ownerGrants.js'

const PROJECT = process.env.FIREBASE_PROJECT_ID || 'rafeeq-22196'
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`

// يتحقق إن اللي بينادي مشرف مسجّل (بريد موثّق) وعنده الصلاحية المطلوبة.
// perm = null → لازم يكون مالك أو superadmin.
// بيرجّع كمان uid بتاع الحساب نفسه: قرار على حساب معيّن لازم يقدر يقارن الفاعل بالهدف،
// والصلاحية لوحدها مش هوية.
export async function requireStaff(req, perm = null, { fetcher = globalThis.fetch, communityMod = false, strictRead = false } = {}) {
  const h = req.headers.authorization || ''
  const token = h.startsWith('Bearer ') ? h.slice(7) : ''
  if (!token) return { ok: false, status: 401, error: 'Unauthorized' }
  try {
    const r = await fetcher(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${getWebApiKey()}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token })
    })
    if (strictRead && r.status >= 500) return {ok:false,status:503,error:'Auth check unavailable'}
    const j = await r.json()
    const u = j.users && j.users[0]
    if (!u || !u.email || !u.emailVerified) return { ok: false, status: 401, error: 'Unauthorized' }
    const email = u.email.toLowerCase()
    const uid = u.localId || ''
    // Owner authority comes from one place now: the three root addresses, then the ownerGrants row. The read uses
    // the caller's own token, which the rules allow for their own row, so the server never needs the service account
    // to answer "is this person an owner".
    const owner = await isOwnerEmail(email, e => readOwnerGrant(e, { base: DOCS, headers: { Authorization: `Bearer ${token}` }, fetcher }))
    if (owner) return { ok: true, email, uid, role: 'owner' }
    const d = await fetcher(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/admins/${encodeURIComponent(email)}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!d.ok) return { ok: false, status: strictRead && ![403,404].includes(d.status) ? 503 : 403, error: 'Forbidden' }
    const f = (await d.json()).fields || {}
    const role = f.role && f.role.stringValue
    if (role === 'superadmin') return { ok: true, email, uid, role }
    const boxes = (f.perms && f.perms.mapValue && f.perms.mapValue.fields) || {}
    const has = p => !!(boxes[p] && boxes[p].booleanValue)
    const perms = Array.isArray(perm) ? perm : perm ? [perm] : []
    // A list means "any one of these", so it belongs only to an action that truly accepts either box. An admin
    // action that needs one permission names one permission.
    // communityMod mirrors the community screen's own audience (src/utils/communityAdminAccess.js): a community_mod
    // record reaches a community action without the box, and a stored box keeps its explicit restriction.
    // Two rules, and since 26 Dec 2026 both sides apply the same two:
    //   1. an explicit community box written by an owner is a grant on its own - it reaches the action with or
    //      without the tickets box (perms.some(has) below, and the screen's `permissions.community === true`);
    //   2. a legacy community_mod record reaches it only with tickets AND no community override on the record.
    // Until 26 Dec the screen applied rule 2 first and hid the whole panel from a box-holder with no tickets, while
    // this server already let that record through. The screen was changed to mirror this file (26 Dec 2026,
    // src/utils/communityAdminAccess.js, tests/communityAdminPermissions20261221.test.mjs), so the two audiences are
    // now the same one. This comment is the record of that: it was a mismatch, and it was closed on the screen side.
    const communityRole = communityMod && perms.includes('community') && role === 'community_mod' && has('tickets') && !Object.hasOwn(boxes, 'community')
    const allowed = perms.some(has) || communityRole
    return allowed ? { ok: true, email, uid, role } : { ok: false, status: 403, error: 'Forbidden' }
  } catch {
    return { ok: false, status: 500, error: 'Auth check failed' }
  }
}
