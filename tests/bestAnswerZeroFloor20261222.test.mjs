// Withdrawing a best answer took points back with a bare increment. communityProfiles.points was clamped at zero, but
// pointsBalances.balance and pointsMonths.members.reputationXp were not: a member who spent the points and then had the
// answer withdrawn ended up with a negative store balance and negative XP (independent review, P1).
import assert from 'node:assert/strict'
import test from 'node:test'

import { planBestAnswerReward } from '../server/_bestAnswerRewards.js'
import { awardKey } from '../server/_rewards.js'

const root = 'projects/test/databases/(default)/documents'
const doc = (name, fields) => ({ name, updateTime: '2026-12-22T00:00:00Z', fields: toFields(fields) })

// The same REST shape fromFsDoc reads.
function toFields(obj) {
  const out = {}
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'number') out[k] = { integerValue: String(v) }
    else if (typeof v === 'boolean') out[k] = { booleanValue: v }
    else out[k] = { stringValue: String(v) }
  }
  return out
}

const post = { name: `${root}/communityPosts/p1`, uid: 'u_asker', status: 'active', acceptedCommentId: 'c1' }

function planner({ balance, xp, points }) {
  const key = 'qualifiedAwards/' + awardKey('bestAnswer', 'p1')
  const store = {
    [key]: doc(`${root}/` + key, {
      policyVersion: 1, active: true, uid: 'u_author', points: 15, commentId: 'c1', month: '2026-12', revision: 2
    }),
    'communityProfiles/u_author': doc(`${root}/communityProfiles/u_author`, { uid: 'u_author', points, bestAnswersCount: 1 }),
    'pointsBalances/u_author': doc(`${root}/pointsBalances/u_author`, { balance, reputationXp: xp }),
    'pointsMonths/2026-12/members/u_author': doc(`${root}/pointsMonths/2026-12/members/u_author`, { reputationXp: xp })
  }
  return { store }
}

test('a withdrawal clamps the store balance and the monthly XP at zero', async () => {
  const { store } = planner({ balance: 5, xp: 0, points: 0 })
  const plan = await planBestAnswerReward({
    root, read: async p => store[p] || null, postId: 'p1',
    postRaw: doc(`${root}/communityPosts/p1`, { uid: 'u_asker', status: 'active', acceptedCommentId: 'c1' }),
    actor: 'u_asker', at: '2026-12-22T00:00:00.000Z', withdraw: true
  })
  assert.equal(plan.handled, true)
  const balanceWrite = plan.writes.find(w => w.update?.name?.endsWith('/pointsBalances/u_author'))
  assert.ok(balanceWrite, 'the balance is written')
  assert.equal(balanceWrite.update.fields.balance.integerValue, '0', 'never below zero')
  assert.equal(balanceWrite.updateTransforms, undefined, 'a clamped value, not a blind increment')
  const monthWrite = plan.writes.find(w => w.update?.name?.endsWith('/pointsMonths/2026-12/members/u_author'))
  assert.ok(monthWrite, 'the monthly XP is written')
  assert.equal(monthWrite.update.fields.reputationXp.integerValue, '0')
})
