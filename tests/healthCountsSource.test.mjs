// The four counts on the health screen are counts of files bundled into the app. They used to print a bare number with
// a bare label, which reads exactly like a server count, and the tab next door prints a real «آخر قراءة» line. Each
// count now names the module it was counted from and says it is app data, and none of them borrows the read wording.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../src/AdminHealth.jsx', import.meta.url), 'utf8')

test('each bundled count names its module in Arabic and keeps the path in the title', () => {
  // 19 Dec 2026 (Muse's removal list): the sentence printed four times under the four counts now prints once, above
  // them. What must not come back is a count with no source at all: the line above covers the four, and the
  // recorded-absences line keeps its own.
  const lines = source.match(/من ملف (الأماكن|المدارس|الخدمات|المواصلات) المدمج · بيانات التطبيق، مش قراءة من السيرفر/g) || []
  assert.equal(lines.length, 1, 'the source sentence is printed once, above the counts, and the absences line keeps its own')
  assert.match(source, /الأرقام الأربعة من ملفات التطبيق المدمجة، مش قراءة من السيرفر/, 'one line above the four counts says they are bundled')
  assert.ok(!/من src\/data/.test(source.replace(/title=\{at\('[^']*'\)\}/g, '')), 'a code path is still read aloud inside an Arabic sentence')
  for (const path of ['src/data/places.js', 'src/data/schools.js', 'src/data/services.js', 'src/data/transit.js']) {
    assert.ok(source.includes(`title={at('من ${path}.`), `${path} is not carried in a title`)
  }
  assert.equal((source.match(/title=\{at\('من src\/data\/places\.js\./g) || []).length, 2, 'places feeds two of the counts; transit stations come from transit.js')
  assert.match(source, /مفيش قراءة من السيرفر ومفيش تاريخ قراءة/)
})

test('no read-date wording is borrowed onto a bundled count', () => {
  const card = source.slice(source.indexOf('جودة بيانات التطبيق'), source.indexOf('مواعيد مراجعة محتوى الخدمات'))
  assert.ok(!/آخر قراءة/.test(card), 'a bundled count claims a read date')
  assert.ok(!/من الكاش/.test(card), 'a bundled count claims a cache read')
  // the counts themselves still come from the validator, not from a literal
  assert.match(source, /dataQuality\.places\.stats\.totalPlaces/)
  assert.match(source, /dataQuality\.schools\.stats\.schools/)
  assert.match(source, /dataQuality\.services\.stats\.builtin/)
})

// The 490 line («مكان مواعيده مش منشورة رسميًا») is a bundled-data count too, so it carries the same sentence as the
// other four instead of standing alone as a bare number.
test('the recorded-absence count carries the same source line', () => {
  const line = source.split('\n').find(l => l.includes('recorded-absences')) || ''
  assert.match(line, /مكان مواعيده مش منشورة رسميًا/, 'the count and its sentence are still there')
  assert.match(line, /من ملف الأماكن المدمج · بيانات التطبيق، مش قراءة من السيرفر/)
  assert.match(line, /title=\{at\('من src\/data\/places\.js\./)
})
