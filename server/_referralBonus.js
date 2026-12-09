import { partialUpdateWrite } from './_firebaseAdmin.js'
import { memberPointsLedgerWrite } from './_pointsLedger.js'

// A referral bonus is written by claim_referral in the same commit that records the invitation, under a
// deterministic ledger id: `${inviterUid}_referral_${inviteeUid}`. So a referral row whose ledger row is missing is
// a claim that recorded the invitation but never credited the inviter — an old row from before the ledger existed,
// or a commit that failed halfway. This planner decides from the rows and the ledger ids exactly what a backfill
// would write, so the screen can show the amount, and the inviter's balance before and after, before anything is
// committed. It writes nothing and reads nothing: the caller passes both lists.
export const referralLedgerId = (inviterUid, inviteeUid) => `${inviterUid}_referral_${inviteeUid}`

export function planReferralBonus({ inviterUid, referrals = [], creditedIds = [], rate }) {
  if (!inviterUid) return { error: 'uid' }
  const points = Number(rate)
  if (!Number.isSafeInteger(points) || points <= 0) return { error: 'rate' }
  const credited = new Set(creditedIds)
  const seen = new Set()
  const missing = []
  for (const row of referrals) {
    if (!row || row.inviterUid !== inviterUid) continue
    const inviteeUid = row.inviteeUid
    if (!inviteeUid || inviteeUid === inviterUid) continue
    const id = referralLedgerId(inviterUid, inviteeUid)
    if (credited.has(id) || seen.has(id)) continue
    seen.add(id)
    missing.push(inviteeUid)
  }
  return { missing, count: missing.length, points: missing.length * points, rate: points }
}

// One credit per missing referral, under the same deterministic id the claim would have used, so a second run of
// this backfill cannot credit the same invitation twice: the ledger write is created with exists:false and fails the
// whole commit instead of double-paying.
export function referralBonusWrites({ root, inviterUid, balance, missing, rate, now, actor }) {
  const writes = []
  for (const inviteeUid of missing) {
    const ledger = memberPointsLedgerWrite({
      root,
      uid: inviterUid,
      delta: rate,
      category: 'referral',
      reason: 'مكافأة دعوة صديق جديد (تعويض سجل سابق)',
      refId: inviteeUid,
      actor,
      at: now
    })
    if (!ledger) return { error: 'ledger' }
    writes.push(ledger)
  }
  if (!writes.length) return { writes: [] }
  const next = (Number(balance) || 0) + rate * missing.length
  writes.push(partialUpdateWrite(`${root}/communityProfiles/${inviterUid}`, { points: next, updatedAt: now }))
  return { writes, points: next }
}
