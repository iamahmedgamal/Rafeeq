import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PLACES_BY_SERVICE } from '../src/data/places.js'

// The list row printed the raw hours field, so the 478 rows whose hours were never published rendered an empty
// line where the hours belong, and the sheet printed a sentence that ended in a colon with nothing after it. A row
// whose hours were never published is a different state from a row whose hours are merely unconfirmed: it must not
// borrow the unconfirmed sentence, and the badge must not sit on it claiming uncertainty about nothing.
const seen = new Map()
for (const list of Object.values(PLACES_BY_SERVICE)) for (const p of list) if (!seen.has(p.id)) seen.set(p.id, p)
const rows = [...seen.values()]
// Ahmed ruled out a phone prompt on this line: a blank reads as broken and «اتصل للتأكد» reads as our failure to
// look it up. The honest sentence is that the source does not publish them.
const SENTENCE = 'المواعيد مش منشورة رسميًا'

test('no row prints an empty hours line: the list row, the nearest card and the sheet read one source', () => {
  const src = readFileSync('src/components/Places.jsx', 'utf8')
  assert.ok(!src.includes('{p.hours}'), 'the list row still prints the raw hours field, so a row with none renders a blank line')
  assert.ok(!src.includes('{nearest.p.hours}'), 'the nearest card still prints the raw hours field')
  assert.ok(!src.includes('حالة تشغيل حية: {latinDigits(sheet.hours)}'), 'the sheet still ends its hours sentence with an empty value')
  // The list row prints the hours only on the rows that have them. The sentence for a row whose hours nobody
  // publishes belongs to the office sheet, where one office is open on screen: 478 rows repeating it is noise.
  assert.ok(!src.includes('}>{placeHoursText(p)}</p>'), 'the list row still prints the hours sentence on every row')
  assert.ok(src.includes('{hasHours&&<p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400"'), 'the list row does not guard its hours line')
  assert.ok(src.includes('placeHoursText(nearest.p)'), 'the nearest card does not read the shared hours text')
  assert.ok(src.includes('placeHoursDetailText(sheet)'), 'the sheet does not read the shared hours text')
  assert.ok(src.includes('{hasHours&&'), 'the unconfirmed-hours badge is not conditional on the row carrying hours')
  assert.ok(!src.includes('غير محدد'), 'the screen must not print غير محدد')
})

test('a row with no hours reads as not published, and a row with hours reads as itself', async () => {
  const { placeHoursText, placeHoursDetailText, placeHoursPublished, HOURS_NOT_PUBLISHED } = await import('../src/utils/placeHours.js')
  assert.equal(HOURS_NOT_PUBLISHED, SENTENCE, 'the sentence is the one the screen was told to print')
  assert.equal(placeHoursText({}), SENTENCE)
  assert.equal(placeHoursText({ hours: '   ' }), SENTENCE)
  assert.equal(placeHoursPublished({}), false)
  assert.equal(placeHoursPublished({ hours: 'السبت إلى الخميس 8 ص - 3 م' }), true)
  const published = rows.filter(p => placeHoursPublished(p))
  const unpublished = rows.filter(p => !placeHoursPublished(p))
  assert.equal(published.length + unpublished.length, rows.length)
  assert.ok(published.length > 0 && unpublished.length > 0, 'the catalogue still holds both states')
  for (const p of published) assert.equal(placeHoursText(p), p.hours, `${p.id} prints its own hours unchanged`)
  for (const p of unpublished) assert.equal(placeHoursText(p), SENTENCE, `${p.id} ${p.name} reads as not published`)
  // The row that records the absence keeps the long sentence for the sheet and the short one for the list.
  const recorded = rows.filter(p => p.hours === 'غير معلنة في مصدر رسمي — تُراجع قبل الزيارة')
  assert.ok(recorded.length > 0, 'no row records the absence in its own field')
  for (const p of recorded) {
    assert.equal(placeHoursText(p), SENTENCE, `${p.id} prints the short sentence in the list`)
    assert.equal(placeHoursDetailText(p), 'غير معلنة في مصدر رسمي — تُراجع قبل الزيارة', `${p.id} prints the long sentence in the sheet`)
    assert.equal(placeHoursPublished(p), false, `${p.id} is not counted as a published timetable`)
  }
  // A row without published hours carries no hours line in the list at all, so nothing there can read as a blank
  // value we lost; the sheet is where the absence is named.
  for (const p of unpublished) assert.ok(!placeHoursPublished(p), `${p.id} is not counted as carrying a timetable`)
})
