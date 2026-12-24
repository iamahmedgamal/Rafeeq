import { randomUUID } from 'node:crypto'
import { isRootOwner } from './_ownerGrants.js'
import { planOwnerGrantWrite } from './_ownerGrants.js'

// Granting an owner is one write of two documents: the grant row and the audit event. They go out in a single
// Firestore commit, so there is no moment where a grant exists without the record of who made it.
//
// Three things the caller cannot choose: who the actor is (the verified session email), whether they may grant
// (only a root owner - a granted owner cannot hand the authority on), and how the row changes (the planner builds
// it). A refusal writes nothing at all.
export const OWNER_GRANT_ACTIONS = { owner_grant: 'grant', owner_revoke: 'revoke' }

const PLAN_ERRORS = {
  'missing-identity': 'اكتب بريد المالك الأول.',
  'not-root-owner': 'المنح للمالك الأساسي بس.',
  'self-change': 'ما تقدرش تغيّر صلاحيتك بنفسك من هنا.',
  'root-owner': 'ده مالك أساسي أصلًا، وسلطته مش من منحة فمش بتتغيّر من هنا.',
  'invalid-email': 'اكتب بريد إلكتروني صحيح.',
  'unknown-action': 'العملية غير معروفة.',
  'missing-time': 'الطلب ما اتنفذش، جرّب تاني.'
}

export async function runOwnerGrant({
  action,
  target,
  actor,
  note = '',
  at,
  readGrant,
  commit
}) {
  // Session first, then authority, then the action: a caller who is not a root owner is refused the same way
  // whatever they sent, so a malformed body cannot become a way to ask "does this action exist".
  if (!actor) return { ok: false, status: 401, error: 'مفيش جلسة.' }
  if (!isRootOwner(actor)) return { ok: false, status: 403, error: 'المنح للمالك الأساسي بس.' }
  const verb = OWNER_GRANT_ACTIONS[action]
  if (!verb) return { ok: false, status: 400, error: 'العملية غير معروفة.' }
  const planned = planOwnerGrantWrite({ email: target, action: verb, actor, at, note })
  if (!planned.ok) return { ok: false, status: 400, error: PLAN_ERRORS[planned.reason] || 'الطلب ما اتنفذش.' }
  const current = typeof readGrant === 'function' ? await readGrant(planned.grant.email) : null
  if (verb === 'grant' && current && current.active === true) return { ok: false, status: 409, error: 'المنحة موجودة بالفعل.' }
  if (verb === 'revoke' && (!current || current.active !== true)) return { ok: false, status: 409, error: 'مفيش منحة شغالة تتشال.' }
  // One write, one precondition: over a row that was read, the version that was read; where there was no row,
  // create-only. Two owners granting at the same instant therefore cannot both land, which is the only way the
  // audit row and the grant stay one decision.
  const precondition = current && typeof current.updateTime === 'string' && current.updateTime
    ? { updateTime: current.updateTime }
    : { exists: false }
  const writes = [
    { path: `ownerGrants/${planned.grant.email}`, value: planned.grant, currentDocument: precondition },
    { path: `ownerAudit/${randomUUID()}`, value: planned.audit }
  ]
  const committed = await commit(writes)
  // A boolean still means "committed or not"; an object carries the reason so a refusal can be diagnosed
  // instead of guessed at.
  const landed = committed === true || committed?.ok === true
  if (!landed) {
    const commit = committed && typeof committed === 'object' ? { status: committed.status ?? null, message: committed.message ?? null } : null
    return { ok: false, status: 409, error: 'الكتابة ما اتأكدتش.', commit }
  }
  return { ok: true, status: 200, grant: planned.grant, audit: planned.audit }
}
