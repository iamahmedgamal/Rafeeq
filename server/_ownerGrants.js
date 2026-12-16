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
  if (action !== 'grant' && action !== 'revoke') return { ok: false, reason: 'unknown-action' }
  const timestamp = at instanceof Date ? at.toISOString() : String(at || '')
  if (!timestamp) return { ok: false, reason: 'missing-time' }
  const grant = action === 'grant'
    ? { email: target, active: true, grantedAt: timestamp, grantedBy: by, ...(note ? { note: String(note).slice(0, 300) } : {}) }
    : { email: target, active: false, revokedAt: timestamp, revokedBy: by, ...(note ? { note: String(note).slice(0, 300) } : {}) }
  const audit = { action: action === 'grant' ? 'owner_grant' : 'owner_revoke', email: target, by, at: timestamp }
  return { ok: true, grant, audit }
}
