// The prayer screen has to say who computed the times, with which angles, and that the body that
// sets the method did not publish them. «المواقيت حسب طريقة الهيئة المصرية العامة للمساحة» names a
// method and reads as if the authority published the numbers, which it did not: AlAdhan computes
// them. Read 09/12/2026, the authority's own daily table (https://www.esa.gov.eg/praytimes.aspx) and
// Dar al-Ifta (https://www.dar-alifta.org/ar/prayer) agree with ours on Fajr, Dhuhr, Maghrib and
// Isha for Cairo, Alexandria, Aswan and Matrouh, and Asr differs by one minute in three of them. So
// the screen links the published table for a place in Egypt instead of implying it prints it.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
const methodLine = (src.match(/data-testid="prayer-method-line"[\s\S]{0,1400}?<\/p>/) || [''])[0]
const sourceBlock = (src.match(/مصدر المواقيت"\)\}<\/summary>[\s\S]{0,2600}?<\/details>/) || [''])[0]

test('the visible method line names the calculator, not only the method', () => {
  assert.ok(methodLine, 'the prayer method line must exist')
  assert.match(methodLine, /AlAdhan/, 'the line must name AlAdhan as the one that computed the times')
  assert.doesNotMatch(methodLine, /المواقيت حسب طريقة/, 'a bare method name reads as if the authority published the times')
})

test('the line prints the angles of the method it names', () => {
  assert.match(src, /const methodAngles = methodPublished \? \(methodScope\(shownMethodId\)\?\.angles \|\| ''\) : ''/)
  assert.match(methodLine, /methodAngles/, 'the line must print the angles, so the method is checkable')
})

test('the source block says the times are not published by an official body', () => {
  assert.ok(sourceBlock, 'the مصدر المواقيت block must exist')
  assert.match(sourceBlock, /مش منشورة من جهة رسمية/)
  assert.match(sourceBlock, /قارن المواقيت بأذان مسجدك المحلي/, 'the local mosque is still the final comparison')
})

test('the authority table is linked for a place in Egypt, and nowhere else', () => {
  assert.match(src, /const esaTableUrl = methodCountry === 'EG' \? 'https:\/\/www\.esa\.gov\.eg\/praytimes\.aspx' : ''/)
  assert.match(methodLine, /esaTableUrl/, 'the visible line links the published table')
  assert.match(sourceBlock, /esaTableUrl/, 'the source block links it too')
  assert.match(sourceBlock, /ممكن تفرق دقيقة عن جدول الهيئة/, 'and says a minute may separate the two')
})

test('a country with no published body still reads as a default, not as an authority', () => {
  assert.match(src, /افتراضية \(مفيش طريقة منشورة لبلدك عند AlAdhan\)/)
  assert.match(methodLine, /methodPublished/, 'the published and default wordings stay separate')
})
