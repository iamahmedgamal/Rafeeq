// The one line the prayer card carries, and the days off that follow from an announced month.
//
// The rule this file holds is Ahmed's (13 Dec 2026): the app reacts to the occasion by itself, and it never
// asserts one Egypt's announcement has not settled. So an Eid exists here only because Dar al-Ifta announced the
// month that starts it, a fast is never suggested on a could-be Eid, and every row it produces carries the
// statement it came from.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const { liveLineForDay, FRIDAY_KAHF_LINE } = await import('../src/utils/liveLine.js')
const { getFastingReminder, HIJRI_EDGE_LINE } = await import('../src/utils/worshipHelpers.js')
const { occasionsOn, holidaysFromHijriRows, nationalOccasionOn, stillUnknownLeftOut } = await import('../src/utils/occasions.js')
const { HIJRI_EGYPT_STARTS } = await import('../src/data/hijriEgyptStarts.js')
const { HOLIDAYS_LEFT_OUT } = await import('../src/data/egyptHolidays.js')
const { egyptHijri } = await import('../src/utils/hijriEgypt.js')

const TZ = 'Africa/Cairo'
// The fasting rule exactly as both screens call it: the resolved Hijri day, the prayer-location clock, and the
// settled flag. Passing it in is what keeps this module from writing the fasting rules a second time.
const fastingFor = (hijri, dateKey, resolved = true) =>
  hijri ? getFastingReminder(hijri, new Date(`${dateKey}T09:00:00Z`), TZ, { unresolved: !resolved }) : null

test('an ordinary Sunday says what Monday is, and an ordinary Wednesday says nothing', () => {
  // Sunday 13 December 2026 = 4 Rajab 1448 (1 Rajab was Thursday 10 December, Dar al-Ifta's statement
  // 12627), the day Ahmed asked for this.
  const sunday = liveLineForDay({ dateKey: '2026-12-13', hijri: '4-7-1448', resolved: true, fasting: fastingFor('4-7-1448', '2026-12-13') })
  assert.equal(sunday.kind, 'sunnah')
  assert.equal(sunday.title, 'صيام غدًا الاثنين')
  // Tuesday 15 December: no occasion, no fast, not Friday.
  assert.equal(liveLineForDay({ dateKey: '2026-12-15', hijri: '6-7-1448', resolved: true, fasting: fastingFor('6-7-1448', '2026-12-15') }), null)
})

test('Friday carries the Kahf, in the same words the reminder uses', () => {
  const friday = liveLineForDay({ dateKey: '2026-12-18', hijri: '9-7-1448', resolved: true, fasting: fastingFor('9-7-1448', '2026-12-18') })
  assert.equal(friday.kind, 'friday')
  // The card draws the two clauses apart, gold then white, and together they are the notification's own sentence.
  assert.equal(friday.title + ' · ' + friday.detail, FRIDAY_KAHF_LINE)
  const prefsSrc = readFileSync(new URL('../src/utils/notificationPrefs.js', import.meta.url), 'utf8')
  assert.ok(prefsSrc.includes("FRIDAY_KAHF_LINE='جمعة مباركة · لا تنسَ سورة الكهف'"), 'the words are the Friday notification\'s')
  const prefs = readFileSync(new URL('../src/utils/notificationPrefs.js', import.meta.url), 'utf8')
  assert.match(prefs, /friday_kahf/, 'the Friday reminder still exists')
  assert.match(prefs, /سورة الكهف/, 'and it is about the same surah the line names')
})

test('the occasion of the day outranks the weekday, and Eid carries no fast', () => {
  const eid = liveLineForDay({ dateKey: '2027-03-10', hijri: '1-10-1448', resolved: true, hijriSource: 'https://www.dar-alifta.org/ar/articles/details/99999' })
  assert.equal(eid.kind, 'eid')
  assert.match(eid.full, /عيد فطر/)
  assert.equal(eid.title, 'عيد فطر مبارك', 'the card gets the short occasion')
  assert.equal(eid.source, 'https://www.dar-alifta.org/ar/articles/details/99999', 'the statement travels with the line')
  const arafah = liveLineForDay({ dateKey: '2027-05-16', hijri: '9-12-1448', resolved: true })
  assert.match(arafah.full, /يوم عرفة/)
  // On the day of Arafah the fasting rule would also speak; the occasion is the one line, and it says the same.
  assert.match(arafah.full, /يكفّر/)
})

test('a day Egypt has not settled never names an occasion', () => {
  // 1 Shawwal by the calculated calendar, with no announcement behind it: no Eid, and no fast either.
  const unsettled = liveLineForDay({ dateKey: '2027-03-10', hijri: '1-10-1448', resolved: false, fasting: fastingFor('1-10-1448', '2027-03-10', false) })
  assert.notEqual(unsettled?.kind, 'eid')
  // Near the end of Ramadan the same flag says only that the month edge is near, in Ahmed's approved words.
  const edge = liveLineForDay({ dateKey: '2027-03-09', hijri: '29-9-1448', resolved: false, fasting: fastingFor('29-9-1448', '2027-03-09', false) })
  assert.equal(edge.kind, 'boundary')
  assert.equal(edge.full, HIJRI_EDGE_LINE)
})

test('tomorrow is named the evening before, for the fasts the weekday rule cannot know', () => {
  const eveOfArafah = liveLineForDay({ dateKey: '2027-05-15', hijri: '8-12-1448', resolved: true, tomorrowHijri: '9-12-1448', tomorrowResolved: true })
  assert.match(eveOfArafah.full, /^غدًا يوم عرفة/)
  const eveOfTasua = liveLineForDay({ dateKey: '2026-06-24', hijri: '8-1-1448', resolved: true, tomorrowHijri: '9-1-1448', tomorrowResolved: true })
  assert.match(eveOfTasua.full, /^غدًا تاسوعاء/)
  const eveOfRamadan = liveLineForDay({ dateKey: '2027-02-09', hijri: '29-8-1448', resolved: true, tomorrowHijri: '1-9-1448', tomorrowResolved: true })
  assert.match(eveOfRamadan.full, /^غدًا أول رمضان/)
  // Tomorrow's occasion is not named when tomorrow is not settled.
  assert.equal(liveLineForDay({ dateKey: '2027-05-15', hijri: '8-12-1448', resolved: true, tomorrowHijri: '9-12-1448', tomorrowResolved: false }), null)
})

test('a national occasion is named with the decree caveat, never as a day off', () => {
  const jan25 = nationalOccasionOn('2027-01-25')
  assert.ok(jan25 && jan25.name.includes('25 يناير'))
  const line = liveLineForDay({ dateKey: '2027-01-25', hijri: '17-8-1448', resolved: false })
  assert.equal(line.kind, 'holiday')
  assert.match(line.full, /النهارده/)
  assert.match(line.fullDetail, /مجلس الوزراء/)
  assert.equal(line.title, 'عيد الشرطة وثورة 25 يناير', 'the card gets the occasion without «النهارده»')
})

test('the days off are built from the announced months, and only from them', () => {
  const rows = holidaysFromHijriRows(HIJRI_EGYPT_STARTS)
  const date = (name, iso) => rows.some(row => row.name === name && row.date === iso)
  // 1 Shawwal 1447 was announced as 20 March 2026; 1 Dhul-Hijjah 1447 as 18 May 2026.
  assert.ok(date('عيد الفطر', '2026-03-20'), 'Eid al-Fitr from the announced month')
  assert.ok(date('وقفة عرفات', '2026-05-26'), 'the Arafah day of the announced Dhul-Hijjah')
  assert.ok(date('عيد الأضحى', '2026-05-27'))
  assert.ok(date('رأس السنة الهجرية', '2026-06-16'))
  assert.ok(date('المولد النبوي', '2026-08-25'))
  assert.ok(rows.every(row => /^https:\/\/www\.dar-alifta\.org\//.test(row.source)), 'every row carries its statement')
  // 1 Shawwal 1448 is not announced yet, so 2027's Eid does not exist as a row.
  assert.ok(!rows.some(row => row.name === 'عيد الفطر' && row.date.startsWith('2027')), 'no Eid invented for a month nobody announced')
  // Every unknown row the card carries is still unknown: none of those months is announced yet.
  const unknown = stillUnknownLeftOut(HOLIDAYS_LEFT_OUT, HIJRI_EGYPT_STARTS).map(row => row.label)
  assert.equal(unknown.length, HOLIDAYS_LEFT_OUT.length)
  // The moment the month lands, the row leaves the «لسه ما اتعلنش» list — that is the whole point of naming the
  // month on each row instead of hard-coding the sentence.
  const withShawwal = [...HIJRI_EGYPT_STARTS, { hy: 1448, hm: 10, start: '2027-03-10', source: 'https://www.dar-alifta.org/ar/articles/details/99999' }]
  const after = stillUnknownLeftOut(HOLIDAYS_LEFT_OUT, withShawwal).map(row => row.label)
  assert.ok(!after.some(label => label.includes('عيد الفطر')), 'the announced Eid is no longer listed as unknown')
  assert.ok(after.some(label => label.includes('المولد')), 'a month nobody announced still is')
})

test('no line ever carries an Arabic-Indic digit', () => {
  // Ahmed, 26 Nov: Latin digits everywhere except the Quran.
  const bad = /[\u0660-\u0669\u06F0-\u06F9]/
  let t = Date.parse('2026-12-13T00:00:00Z')
  for (let i = 0; i < 400; i++) {
    const key = new Date(t + i * 86400000).toISOString().slice(0, 10)
    const today = egyptHijri(key)
    const nextKey = new Date(t + (i + 1) * 86400000).toISOString().slice(0, 10)
    const next = egyptHijri(nextKey)
    const hijri = today ? `${today.day}-${today.month}-${today.year}` : ''
    const line = liveLineForDay({
      dateKey: key, hijri, resolved: today?.resolved === true, hijriSource: today?.source,
      tomorrowHijri: next ? `${next.day}-${next.month}-${next.year}` : '', tomorrowResolved: next?.resolved === true,
      fasting: fastingFor(hijri, key, today?.resolved === true)
    })
    if (line) assert.ok(!bad.test(`${line.title}${line.detail}`), `${key}: ${line.title}`)
  }
})

test('the occasion alone always fits the fixed box, and the clause only when the box allows', () => {
  // home v5 (13 Dec): the live line is a 326x20dp box with nowrap, and the card prints «occasion · clause» only
  // when the composed line is 32 characters or fewer, the occasion alone otherwise. So the occasion itself must
  // never exceed that budget, whatever day it lands on; the clause is the card's decision, not this module's.
  const boxChars = 32
  let t = Date.parse('2026-12-13T00:00:00Z')
  let seen = 0
  for (let i = 0; i < 400; i++) {
    const key = new Date(t + i * 86400000).toISOString().slice(0, 10)
    const today = egyptHijri(key)
    const nextKey = new Date(t + (i + 1) * 86400000).toISOString().slice(0, 10)
    const next = egyptHijri(nextKey)
    const hijri = today ? `${today.day}-${today.month}-${today.year}` : ''
    const line = liveLineForDay({
      dateKey: key, hijri, resolved: today?.resolved === true, hijriSource: today?.source,
      tomorrowHijri: next ? `${next.day}-${next.month}-${next.year}` : '', tomorrowResolved: next?.resolved === true,
      fasting: fastingFor(hijri, key, today?.resolved === true)
    })
    if (!line || line.kind === 'boundary') continue
    seen++
    assert.ok(line.title.length <= boxChars, `${key}: «${line.title}» is ${line.title.length} characters`)
  }
  assert.ok(seen > 100, 'the sweep actually produced lines')
})

test('the occasion table only names days a month announcement can settle', () => {
  // Every row is a fixed Hijri day, so the day exists only because a month row exists.
  for (const occasion of occasionsOn('1-10-1448')) assert.equal(occasion.hm, 10)
  assert.deepEqual(occasionsOn(''), [])
  assert.deepEqual(occasionsOn('31-12-1448'), [])
  // The Eid block is the whole month, not one day: a person opening the app on day three still sees the Eid.
  assert.equal(occasionsOn('3-10-1448').length, 1)
})

test('both screens hand the line the resolved day, and tomorrow the same way', () => {
  const home = readFileSync(new URL('../src/components/HomeHub.jsx', import.meta.url), 'utf8')
  const worship = readFileSync(new URL('../src/components/Worship.jsx', import.meta.url), 'utf8')
  for (const [name, src] of [['home', home], ['worship', worship]]) {
    assert.match(src, /liveLineForDay\(\{/, `${name} asks the one resolver`)
    assert.match(src, /resolved:\s*todayHijri(?:Day)?\.resolved/, `${name} passes today's settled flag`)
    assert.match(src, /tomorrowResolved:\s*tomorrowHijri(?:Day)?\?\.resolved\s*===\s*true/, `${name} passes tomorrow's settled flag`)
  }
  assert.doesNotMatch(home, /liveLineForDay\(\{[^}]*hijri: pt\.hijri/, 'the provider date is not read straight')
  // Home v5's own composition stays: the resolver feeds it, it does not replace it.
  assert.match(home, /const short=fr\.detail\.split\('\.'\)\[0\]\.trim\(\)/, 'the card still takes the first clause')
  assert.match(home, /detail:\(short&&\(fr\.title\+' · '\+short\)\.length<=32\)\?short:''/, 'and still only when it fits the box')
  assert.match(home, /data-testid="home-live-line"/, 'and the fixed box is still the one that draws it')
  assert.match(worship, /liveLine\.full \|\| liveLine\.title/, 'the prayer screen prints the sentence, not the card pair')
})
