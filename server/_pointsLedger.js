import { partialUpdateWrite } from './_firebaseAdmin.js'

// Preserve the legacy ledger and its unit. Do not turn profile points into store credit.
export function adminPointsLedgerWrite({ root, id, uid, delta, reason, actor, at }) {
  if (!Number.isFinite(delta) || !delta) return null
  return partialUpdateWrite(`${root}/pointsLedger/${id}`, {
    uid, delta, category: 'admin_adjustment', reason: String(reason || '').trim().slice(0, 200),
    refId: uid, actor, createdAt: at
  }, { exists: false })
}

// A member award is one commit: the row that says why the balance moved travels with the balance. The row id is
// fixed by the event (account, category, reference), so a retried award cannot be written twice and a commit that
// is refused leaves neither the balance nor the row behind.
export function memberPointsLedgerWrite({ root, uid, delta, category = 'interaction', reason = '', refId = '', actor = 'system', at }) {
  const amount = Number(delta)
  if (!uid || !Number.isFinite(amount) || !amount) return null
  const segment = value => String(value || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80)
  const id = [segment(uid), segment(category), segment(refId)].filter(Boolean).join('_')
  if (!id) return null
  return partialUpdateWrite(`${root}/pointsLedger/${id}`, {
    uid, delta: amount, category, reason: String(reason || '').slice(0, 200),
    refId: String(refId || '').slice(0, 120), actor: String(actor || 'system').slice(0, 120), createdAt: at
  }, { exists: false })
}
