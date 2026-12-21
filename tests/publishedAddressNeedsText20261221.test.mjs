// A source is not an address (owner, 21 Dec 2026).
//
// Three rows arrived with a source and no address at all - the ETA directory marks them `addressUnavailable`. The
// directory attached `publishedAddress` to them anyway, because the only test was "the row has no address", so the row
// read as if it had a published address with nothing under it. No row is removed: the claim is what goes away.
import test from 'node:test'
import assert from 'node:assert/strict'
import { publishedAddressText, hasPublishedAddress, withPublishedAddress } from '../src/utils/publishedAddress.js'
import { PUBLISHED_ADDRESSES } from '../src/data/publishedAddresses.js'

const eta = { src: 'https://eta.gov.eg/ar/taxation-districts', kind: 'eta-directory', addressUnavailable: true }

test('a row with no address does not borrow a source', () => {
  const row = { id: 'eta-1037', name: 'مأمورية ضرائب' }
  assert.equal(publishedAddressText(eta), '')
  assert.equal(hasPublishedAddress(eta), false)
  const out = withPublishedAddress(row, eta)
  assert.equal(out, row, 'the row object is returned untouched')
  assert.equal('publishedAddress' in out, false, 'a row with no text must not carry a publishedAddress')
})

test('whitespace is not an address either', () => {
  assert.equal(publishedAddressText({ address: '   ', src: 'x' }), '')
  assert.equal(withPublishedAddress({ id: 'r' }, { address: '  ' }).publishedAddress, undefined)
})

test('a published address still fills an empty row, and never replaces one', () => {
  const out = withPublishedAddress({ id: 'office-1' }, { address: 'حي السالم بالطور', src: 'http://giza', page: 12 })
  assert.equal(out.address, 'حي السالم بالطور')
  assert.deepEqual(out.publishedAddress, { src: 'http://giza', page: 12 })
  const kept = withPublishedAddress({ id: 'office-2', address: 'عنوان موجود' }, { address: 'تاني', src: 'x' })
  assert.equal(kept.address, 'عنوان موجود')
  assert.equal(kept.publishedAddress, undefined)
})

test('the three ETA rows are marked, not silently empty', () => {
  for (const id of ['eta-1037', 'eta-954', 'eta-1036']) {
    const entry = PUBLISHED_ADDRESSES[id]
    assert.ok(entry, `${id} is missing from the published addresses`)
    assert.equal(entry.addressUnavailable, true, `${id} has no address and must say so`)
    assert.equal(hasPublishedAddress(entry), false, `${id} claims a published address with no text`)
  }
})

test('no entry anywhere claims an address it does not carry', () => {
  const liars = Object.entries(PUBLISHED_ADDRESSES)
    .filter(([, entry]) => entry && entry.src && !publishedAddressText(entry) && entry.addressUnavailable !== true)
    .map(([id]) => id)
  assert.deepEqual(liars, [], 'these entries carry a source and no address text: mark them addressUnavailable or give them the text')
})
