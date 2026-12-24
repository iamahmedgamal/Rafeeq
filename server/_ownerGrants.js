// Owner authority in one place.
//
// Until now "who is an owner" lived in six copies of the same three addresses: the rules, the auth module, the
// payment alerts, the community API, the client config and the staff editor. Granting an owner meant a code
// change, a build and a deploy, and nothing recorded who did it or when.
//
// The three addresses below stay the root of trust: they are the people who can hand out and take back a grant,
// so they cannot themselves be granted away. Everyone else is an owner only while their `ownerGrants` row says
// `active: true`. The row is never deleted, because a deletion leaves no record of who removed it.

export const ROOT_OWNER_EMAILS = Object.freeze([
  'iamahmedgamal.ag@gmail.com',
  'rafeeqapp.eg@gmail.com',
  'ahmedgamalhq@gmail.com'
])

export const OWNER_GRANT_COLLECTION = 'ownerGrants'
export const OWNER_AUDIT_COLLECTION = 'ownerAudit'

export const normalizeEmail = value => String(value || '').trim().toLowerCase()

export const isRootOwner = email => ROOT_OWNER_EMAILS.includes(normalizeEmail(email))

// The short circuit is the cost rule, not a style choice: a root owner is answered without reading Firestore at
// all, and only an address outside the list costs a read. `readGrant` is injected so the check is testable
// without an emulator and so the caller decides which credential performs the read.
export async function isOwnerEmail(email, readGrant) {
  const normalized = normalizeEmail(email)
  if (!normalized) return false
  if (isRootOwner(normalized)) return true
  if (typeof readGrant !== 'function') return false
  const grant = await readGrant(normalized)
  return !!(grant && grant.active === true)
}

// A grant or a revocation is planned as a pair: the row that carries the current state and the audit event that
// says who did it. The actor comes from the verified session, never from the request body, and a revocation is an
// event on the same row - deleting it would erase the fact that it ever existed.
export function planOwnerGrantWrite({ email, action, actor, at, note = '' }) {
  const target = normalizeEmail(email)
  const by = normalizeEmail(actor)
  if (!target || !by) return { ok: false, reason: 'missing-identity' }
  if (!isRootOwner(by)) return { ok: false, reason: 'not-root-owner' }
  if (target === by) return { ok: false, reason: 'self-change' }
  // A root address is already an owner without a row, and revoking a row cannot take that authority away.
  // Refuse both directions instead of writing an audit event that claims a change which never happened.
  if (isRootOwner(target)) return { ok: false, reason: 'root-owner' }
  // The target becomes a Firestore document id. Anything that is not one plain email address is not a grant
  // target, and a slash in it must never be allowed to reshape the document path.
  if (!/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(target)) return { ok: false, reason: 'invalid-email' }
  if (action !== 'grant' && action !== 'revoke') return { ok: false, reason: 'unknown-action' }
  const timestamp = at instanceof Date ? at.toISOString() : String(at || '')
  if (!timestamp) return { ok: false, reason: 'missing-time' }
  const reason = String(note || '').trim().slice(0, 300)
  const grant = action === 'grant'
    ? { email: target, active: true, grantedAt: timestamp, grantedBy: by, ...(reason ? { note: reason } : {}) }
    : { email: target, active: false, revokedAt: timestamp, revokedBy: by, ...(reason ? { note: reason } : {}) }
  // The screen promises that the reason is recorded in the audit log, so the event itself carries it. The grant
  // row is replaced by the next event; the audit event is the part that must still explain this one later.
  const audit = { action: action === 'grant' ? 'owner_grant' : 'owner_revoke', email: target, by, at: timestamp, ...(reason ? { note: reason } : {}) }
  return { ok: true, grant, audit }
}

// The Firestore shape of a grant, read through whatever credential the caller has: the rules let an owner read
// their own row, and the service account reads anyone's. One reader keeps every caller on the same definition of
// "active" instead of three slightly different ones.
export async function readOwnerGrant(email, { base, headers, fetcher = globalThis.fetch } = {}) {
  const target = normalizeEmail(email)
  if (!target || !base || !headers || typeof fetcher !== 'function') return null
  // Never throws. A lookup that fails is "no grant", which is the safe direction: the root list is still checked
  // first by the caller, and a broken read must not turn a 403 into a 500 on every staff path.
  try {
    const response = await fetcher(`${base}/ownerGrants/${encodeURIComponent(target)}`, { headers })
    if (!response || !response.ok) return null
    const body = await response.json()
    const fields = body.fields || {}
    // The row's own version travels with the answer: a writer that read it can then refuse to overwrite a change
    // it never saw, which is the difference between one grant and two (24 Dec 2026).
    return {
      active: !!(fields.active && fields.active.booleanValue === true),
      ...(typeof body.updateTime === 'string' && body.updateTime ? { updateTime: body.updateTime } : {})
    }
  } catch {
    return null
  }
}

// Everyone who holds owner authority right now: the root list, plus every grant row that is still active. The
// payment alerts address their messages by email, so they need the whole set rather than one answer.
export async function listOwnerEmails({ base, headers, fetcher = globalThis.fetch } = {}) {
  const emails = new Set(ROOT_OWNER_EMAILS)
  if (!base || !headers || typeof fetcher !== 'function') return [...emails]
  // The whole lookup is one guarded block, not just the request: a response body that fails to parse is the same
  // kind of broken lookup as an offline fetcher, and a payment alert must lose the extra recipients, never throw.
  try {
    const response = await fetcher(`${base}:runQuery`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: OWNER_GRANT_COLLECTION }],
          where: { fieldFilter: { field: { fieldPath: 'active' }, op: 'EQUAL', value: { booleanValue: true } } },
          limit: 50
        }
      })
    })
    if (!response || !response.ok) return [...emails]
    const rows = await response.json()
    for (const row of Array.isArray(rows) ? rows : []) {
      const name = row && row.document && row.document.name
      if (!name) continue
      const id = decodeURIComponent(String(name).split('/').pop() || '')
      if (id) emails.add(normalizeEmail(id))
    }
  } catch {
    return [...emails]
  }
  return [...emails]
}
