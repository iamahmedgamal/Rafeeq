import test from 'node:test'
import assert from 'node:assert/strict'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { placeGovernorate } from '../src/utils/placeStatus.js'

// Three rows name no governorate in their text and carry no gov, so they sat in أخرى: the Boulaq Abul-Ela
// traffic unit, the Helmiya El-Zaitoun recruitment area and the Alfy insurance centre. All three are Cairo
// places, but the name proves nothing - «حلمية الزيتون» and «الألفي» are district names, not governorates.
// The governorate is taken from sources that name the district, and each source is carried on the row.
const seen = new Map()
for (const list of Object.values(PLACES_BY_SERVICE)) for (const p of list) if (!seen.has(p.id)) seen.set(p.id, p)
const rows = [...seen.values()]

const SOURCED = [
  ['office-046', 'وحدة مرور بولاق أبو العلا'],
  ['office-065', 'منطقة تجنيد وتعبئة حلمية الزيتون'],
  ['office-068', 'التأمينات الاجتماعية - المركز الرئيسي (الألفي)'],
]

test('the three rows whose names name no governorate carry a sourced governorate', () => {
  for (const [id, name] of SOURCED) {
    const p = seen.get(id)
    assert.ok(p, `${id} is still in the catalogue`)
    assert.equal(p.name, name, `${id} name unchanged`)
    assert.equal(p.gov, 'القاهرة', `${id} ${name} carries the governorate its sources name`)
    assert.ok(Array.isArray(p.govSources) && p.govSources.length >= 2, `${id} ${name} carries at least two sources`)
    for (const s of p.govSources) {
      assert.match(s.url, /^https:\/\//, `${id} source ${s.publisher} has a url`)
      assert.ok(s.publisher, `${id} source has a publisher`)
    }
    assert.equal(placeGovernorate(p), 'القاهرة', `${id} ${name} is filed under القاهرة`)
  }
})

test('no row sits in أخرى while a source names its governorate', () => {
  const stranded = rows.filter(p => !p.gov && placeGovernorate(p) === 'أخرى')
  assert.deepEqual(stranded.map(p => `${p.id} ${p.name}`), [], 'a row in أخرى with no gov has no source for one')
})
