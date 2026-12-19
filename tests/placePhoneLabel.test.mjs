// The office sheet dials whatever number the directory holds, and none of the 335 numbers it holds
// carries a recorded source. A tap-to-call button that says nothing reads as "this is the office's
// number"; the hours on the same screen already say they are unconfirmed, so the phone says it too.
// The sentence reads the source field rather than being a blanket string, so a row that later gains
// a sourced number stops showing it and every other row keeps it.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { EDITABLE_PLACES } from '../src/data/places.js'
import { placePhoneIsSourced } from '../src/utils/placesSchema.js'

test('a phone is sourced only when the recorded edit names the phone field', () => {
  assert.equal(placePhoneIsSourced({ placeTextSource: { fields: ['phone'], url: 'https://example.gov.eg', date: '2026-12-06' } }), true)
  assert.equal(placePhoneIsSourced({ placeTextSource: { fields: ['hours', 'address'] } }), false)
  assert.equal(placePhoneIsSourced({}), false)
  assert.equal(placePhoneIsSourced(null), false)
})

test('the directory has numbers to dial and not one of them is sourced yet', () => {
  const withPhone = EDITABLE_PLACES.filter(row => row.phone)
  assert.ok(withPhone.length > 0, 'the directory carries phone numbers')
  const sourced = withPhone.filter(row => placePhoneIsSourced(row))
  assert.equal(sourced.length, 0, 'no row has a recorded source for its phone today; when one does, this assertion should be tightened to name it rather than loosened')
})

test('the sheet shows the check-this-number sentence beside the number, gated on the source', () => {
  const source = fs.readFileSync(new URL('../src/components/Places.jsx', import.meta.url), 'utf8')
  // 19 Dec 2026: the owner forbids a word that expresses doubt. The sentence now says what to do — the number is not
  // from the office itself, so call and check — and it is still beside the number and still gated on the source field.
  assert.ok(source.includes('الرقم مش من الجهة نفسها — اتصل وتأكد'), 'the sentence exists')
  // The dial button now also requires a dialable number, because four rows store a bare "-"
  // and a button that does nothing is worse than none. This assertion follows that change; it
  // is not loosened - the sentence is still gated on the source field and still beside a number.
  assert.ok(source.includes('telHref(sheet.phone)&&!placePhoneIsSourced(sheet)'), 'and it is gated on the source field, not printed for every row')
  assert.ok(source.includes('href={telHref(sheet.phone)}'), 'the number is still dialable, and only when it is a number')
})
