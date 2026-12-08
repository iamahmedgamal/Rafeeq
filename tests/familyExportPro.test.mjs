import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const family = fs.readFileSync(new URL('../src/components/Family.jsx', import.meta.url), 'utf8')

test('the family export is the last thing on the screen', () => {
  const card = family.indexOf('data-family-export="1"')
  const lastOtherCard = family.indexOf('تذكيرات الأدوية والتطعيمات والحرارة')
  assert.ok(card > -1, 'the export card exists')
  assert.ok(lastOtherCard > -1, 'the reminders card is still there')
  assert.ok(card > lastOtherCard, 'the export card comes after every other card')
  assert.equal(family.indexOf('<section', card + 1), -1, 'nothing but the export card closes the screen')
})

test('the export offers CSV, Excel and PDF', () => {
  assert.match(family, /data-family-export-format=\{id\}/)
  for (const format of ["['csv','CSV'", "['xlsx','Excel'", "['pdf','PDF'"]) {
    assert.ok(family.includes(format), `${format} is offered`)
  }
  assert.match(family, /rafeeq-family-data\.csv/, 'a CSV file is actually written')
})

test('a free member is sent to the Pro upsell instead of a file', () => {
  assert.match(family, /if\(!famPro\)\{openProLocked\('تصدير بيانات الأسرة'\);return\}/)
  assert.match(family, /تصدير بيانات الأسرة للبرو/)
})

test('the old optional export block inside the page is gone', () => {
  assert.equal(family.includes('خيارات تصدير'), false)
})
