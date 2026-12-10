import test from 'node:test'
import assert from 'node:assert/strict'
import { rowUsable, usableValue, sanitizeRows, OPTIONAL_BLANK } from '../src/utils/packValidation.js'

const row = (over = {}) => ({ id: 'travel-movements-cert', label: 'إقرار سفر', price: '50', state: 'reported', ...over })

// The default is required, so a caller that forgets the key, or a field someone adds later, cannot slip a blank through.
test('a value with no key at all is refused when it is empty', () => {
  assert.equal(usableValue(''), false)
  assert.equal(usableValue('   '), false)
})

test('an unknown key with an empty string is refused', () => {
  assert.equal(usableValue('', 0, 'somethingAddedLater'), false)
  assert.equal(usableValue('   ', 0, 'somethingAddedLater'), false)
})

test('a whitespace-only name is refused', () => {
  assert.equal(usableValue('   ', 0, 'name'), false)
  assert.equal(rowUsable(row({ name: '   ' })), false)
})

test('a whitespace-only label is refused', () => {
  assert.equal(rowUsable(row({ label: '   ' })), false)
})

test('an empty link is accepted, because blank there means we have no source', () => {
  assert.equal(OPTIONAL_BLANK.includes('link'), true)
  assert.equal(usableValue('', 0, 'link'), true)
  assert.equal(rowUsable(row({ link: '', sourceUrl: '', sourceDate: '', notes: '' })), true)
})

test('an empty required field drops the row', () => {
  assert.equal(rowUsable(row({ price: '' })), false)
  assert.equal(rowUsable(row({ state: '' })), false)
})

test('a blank price passes only when the row carries a verdict instead of a number', () => {
  assert.equal(rowUsable(row({ price: '', state: 'not_published' })), true)
  assert.equal(rowUsable(row({ price: '', state: 'reported', verdictText: 'مفيش تعريفة منشورة' })), true)
  assert.equal(rowUsable(row({ price: '', state: 'reported', verdictText: '   ' })), false)
  assert.equal(rowUsable(row({ price: '   ' })), false)
  assert.equal(sanitizeRows('services', [row({ price: '', state: 'not_published' })]).docs.length, 1)
  assert.equal(sanitizeRows('services', [row({ price: '' })]).dropped, 1)
})

test('markup, over-long, null and a missing id are still refused', () => {
  assert.equal(rowUsable(row({ link: '<script>x</script>' })), false)
  assert.equal(rowUsable(row({ link: 'ا'.repeat(601) })), false)
  assert.equal(rowUsable(row({ link: null })), false)
  assert.equal(rowUsable({ label: 'رسم', link: '' }), false)
})

test('a bad row drops alone and the good one still applies', () => {
  const { docs, dropped } = sanitizeRows('services', [row({ link: '' }), row({ id: 'other', name: '   ' })])
  assert.equal(docs.length, 1)
  assert.equal(dropped, 1)
})
