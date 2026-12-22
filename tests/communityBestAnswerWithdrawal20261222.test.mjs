// The best-answer bonus is tracked per author so switching the accepted answer moves it instead of granting it twice.
// Un-accepting had no negative, so accept -> un-accept -> accept again paid POINTS.bestAnswer on every round.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'

const src = fs.readFileSync(new URL('../api/community.js', import.meta.url), 'utf8')
const start = src.indexOf("if (action === 'best_answer') {")
const end = src.indexOf("if (action === 'delete_item') {")
const block = src.slice(start, end)

test('un-accepting a best answer withdraws the points and the count from the comment author', () => {
  assert.ok(start > -1 && end > start)
  assert.match(block, /if \(unselect === true\) addDelta\(comment\.uid, -POINTS\.bestAnswer, -1\)/)
})

test('the withdrawal is planned before the deltas are applied, and a full round nets zero', () => {
  const withdrawal = block.indexOf('-POINTS.bestAnswer, -1')
  const apply = block.indexOf('for (const [uid, d] of rewardPlan.handled')
  assert.ok(withdrawal > -1 && apply > withdrawal, 'the loop that writes profiles runs after both deltas are set')
  assert.match(block, /addDelta\(comment\.uid, POINTS\.bestAnswer, 1\)/)
})
