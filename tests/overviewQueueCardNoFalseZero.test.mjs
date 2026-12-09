// The queue card printed a zero when one section of six had been read: the number was unknown, not zero, and a
// zero under «أقسام فيها شغل مستني» reads as "nothing is waiting". A partial read is now a dashed placeholder
// with the count of what was actually read, and a card that was never read carries no line under it at all.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const overview = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')
const card = overview.split('\n').find(line => line.includes('label="أقسام فيها شغل مستني"')) || ''

test('a partly read queue card shows a dash, not a zero', () => {
  assert.ok(card, 'the queue card is gone')
  assert.ok(card.includes("measuredQueues.length===queue.length?fmtNum(queueNeeds):measuredQueues.length?'—':'لسه ما اتقرأش'"), 'the queue card still prints a number from a partial read')
})

test('a queue card that was never read carries no line under it', () => {
  assert.ok(card.includes("foot={measuredQueues.length?"), 'the foot is not gated on a real read')
  assert.ok(card.includes(':undefined}'), 'an unread card still prints a line under «لسه ما اتقرأش»')
})

test('a partial read names how much of the card was read', () => {
  assert.ok(card.includes('والباقي لسه ما اتقرأش'), 'a partial read does not say the rest was not read')
})
