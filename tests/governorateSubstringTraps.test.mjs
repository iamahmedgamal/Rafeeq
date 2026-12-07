import test from 'node:test'
import assert from 'node:assert/strict'
import { PLACES_BY_SERVICE } from '../src/data/places.js'
import { getGovernorate } from '../src/utils/placeStatus.js'

// A short keyword fires inside a longer name, and the chip then names a governorate the office is not in. Three
// rows were filed that way: «وحده مرور شبراخيت» under القاهرة because شبرا sits inside شبراخيت (البحيرة), and
// «القنايات» under الصعيد because قنا sits inside القنايات (الشرقية). The coordinates of all three sit within a
// few kilometres of دمنهور and الزقازيق, not of Cairo or Qena.

const wrong = [
  ['وحده مرور شبراخيت', 'الدلتا والقناة'],
  ['شبراخيت - قطاع عام وخاص', 'الدلتا والقناة'],
  ['القنايات - قطاع عام وخاص', 'الدلتا والقناة'],
]

test('a town name does not inherit the governorate of a shorter name inside it', () => {
  for (const [name, expected] of wrong) assert.equal(getGovernorate(name), expected, name)
})

test('the three rows this came from are filed in the Delta chip, not Cairo or Upper Egypt', () => {
  const rows = Object.values(PLACES_BY_SERVICE).flat().filter(p => wrong.some(([n]) => p.name === n))
  assert.ok(rows.length >= 3, 'the rows are still in the catalogue')
  for (const p of rows) assert.equal(getGovernorate(p.name), 'الدلتا والقناة', p.name)
})

test('the keywords the towns were hiding behind still work on their own', () => {
  assert.equal(getGovernorate('حي شبرا'), 'القاهرة')
  assert.equal(getGovernorate('السجل المدني بقنا'), 'الصعيد')
  assert.equal(getGovernorate('سجل مدني شبين القناطر (القليوبية)'), 'الدلتا والقناة')
  assert.equal(getGovernorate('سجل مدني الإسماعيلية 3 (الشيخ زايد)'), 'الدلتا والقناة')
})
