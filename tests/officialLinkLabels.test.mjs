import test from 'node:test'
import assert from 'node:assert/strict'
import { BUILTIN } from '../src/data/services.js'
import { serviceOfficialLinks } from '../src/utils/officialLinks.js'

const row = id => BUILTIN.find(s => s.id === id)

// The card prints «المصدر الحكومي المباشر غير متاح أو غير مصنف» only when there is no authority and
// no portal. A link printed right under that sentence says the opposite of it, so the two may never
// appear together: either the host is named, or there is no link to show.
test('no service shows a source link under the unclassified-source warning', () => {
  const contradictory = BUILTIN
    .filter(s => {
      const ol = serviceOfficialLinks(s)
      return !ol.authority && !ol.portal && (ol.other || ol.directory)
    })
    .map(s => s.id)
  assert.deepEqual(contradictory, [], 'services printing a link and the warning together: ' + contradictory.join(', '))
})

// egyptera.org is the electricity regulator's own site on a .org domain. It is named as a public
// operator with official:false, so the card shows the body's name and the host, and claims neither
// that it is a .gov.eg page nor that no source exists.
test('the electricity regulator is named, not left unclassified', () => {
  const ol = serviceOfficialLinks(row('electricity-tariff'))
  assert.ok(ol.authority, 'the tariff page resolves to a named authority')
  assert.equal(ol.authority.host, 'egyptera.org')
  assert.equal(ol.authority.official, false)
  assert.match(ol.authority.label, /جهاز تنظيم مرفق الكهرباء/)
})

test('a service with no usable link still carries the warning', () => {
  const ol = serviceOfficialLinks(row('smart-electricity-meter'))
  assert.equal(ol.authority, null)
  assert.equal(ol.portal, null)
  assert.equal(ol.other, null)
})
