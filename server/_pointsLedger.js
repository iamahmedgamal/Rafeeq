import { partialUpdateWrite } from './_firebaseAdmin.js'

// Preserve the legacy ledger and its unit. Do not turn profile points into store credit.
export function adminPointsLedgerWrite({ root, id, uid, delta, reason, actor, at }) {
  if (!Number.isFinite(delta) || !delta) return null
  return partialUpdateWrite(`${root}/pointsLedger/${id}`, {
    uid, delta, category: 'admin_adjustment', reason: String(reason || '').trim().slice(0, 200),
    refId: uid, actor, createdAt: at
  }, { exists: false })
}
