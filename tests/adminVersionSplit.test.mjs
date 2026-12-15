// The version card: the bars and the sentence under them are one population, and the parts never add up to more than
// the total the card prints. Production once showed 1,242 across the bars under a sentence that said «من 1079», and the
// missing «غير ذلك» row that followed read as a broken count. What is tested here is the arithmetic and the flag.
import test from 'node:test'
import assert from 'node:assert/strict'
import { versionSplit } from '../src/admin/versionSplit.js'

const sum = items => items.reduce((a, r) => a + r.value, 0)

test('the parts add up to the denominator, with the remainder named', () => {
  const out = versionSplit({ withVer: 1079, versions: [{ v: '2.10.58', n: 513 }, { v: '2.10.55', n: 199 }] })
  assert.equal(out.denom, 1079)
  assert.equal(out.gap, 0)
  assert.equal(sum(out.items), 1079)
  assert.deepEqual(out.items.at(-1), { label: 'غير ذلك', value: 367 })
})

test('named versions above the total are reported, never printed as percentages over a smaller total', () => {
  const out = versionSplit({ withVer: 1079, versions: [{ v: '2.10.58', n: 900 }, { v: '2.10.56', n: 342 }] })
  assert.equal(out.named, 1242)
  assert.equal(out.denom, 1242)
  assert.equal(out.gap, 163)
  assert.equal(sum(out.items), 1242)
  assert.ok(!out.items.some(r => r.label === 'غير ذلك'))
})

test('an unread total falls back to the named versions instead of printing a share over nothing', () => {
  const out = versionSplit({ versions: [{ v: '2.10.58', n: 40 }] })
  assert.equal(out.read, false)
  assert.equal(out.denom, 40)
  assert.equal(out.gap, 0)
  assert.equal(sum(out.items), 40)
})

test('no rows and no counts is an empty card, not a division by zero', () => {
  assert.deepEqual(versionSplit(undefined).items, [])
  assert.deepEqual(versionSplit({}).items, [])
  assert.equal(versionSplit({}).denom, 0)
})
