// The best-answer bonus is tracked per author so switching the accepted answer moves it instead of granting it twice.
// Un-accepting had no negative: the profile write only happened for the comment that was being accepted, so
// accept -> un-accept -> accept again paid POINTS.bestAnswer on every round, with nothing ever taken back.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
const start = src.indexOf("if (action === 'best_answer') {")
const end = src.indexOf("if (action === 'delete_item') {")
const block = src.slice(start, end)

test('un-accepting a best answer withdraws the points and the count', () => {
  assert.ok(start > -1 && end > start)
  assert.match(block, /if \(unselect === true && post\.acceptedCommentId && isSafeId\(post\.acceptedCommentId\)\)/)
  assert.match(block, /addDelta\(fromFsDoc\(await unRes\.json\(\)\)\.uid, -POINTS\.bestAnswer, -1\)/)
})

test('the withdrawal is planned before the deltas are applied', () => {
  const withdrawal = block.indexOf('-POINTS.bestAnswer, -1')
  const apply = block.indexOf('for (const [uid, d] of rewardPlan.handled')
  assert.ok(withdrawal > -1 && apply > withdrawal, 'the loop that writes profiles runs after both deltas are set')
})

test('a grant and a withdrawal are the same amount, so a full round nets zero', () => {
  const grant = block.match(/addDelta\(comment\.uid, POINTS\.bestAnswer, 1\)/)
  const take = block.match(/addDelta\(fromFsDoc\(await unRes\.json\(\)\)\.uid, -POINTS\.bestAnswer, -1\)/)
  assert.ok(grant && take)
})
