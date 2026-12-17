import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminTransitRecords.jsx', import.meta.url), 'utf8')
const transit = readFileSync(new URL('../src/AdminTransit.jsx', import.meta.url), 'utf8')
const admin = readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

// A fare is written to intercityData and the app reads that collection at runtime, but the fare row landed in the app
// only after build 405, so the published app still has no fare surface. An admin who types a fare sees nothing in the
// app until a build above 405 ships, and the row has to say that where they type it, with the build gate that ends it.
// Saving is two steps (مراجعة then تأكيد), so the sentence must not promise a save either.

const SENTENCE = 'سجّلها بمصدرها عادي، وهتظهر للمستخدم مع أول إصدار بيعرض الأجرة.'

test('the fare fields say what to do and when the fare reaches the app', () => {
  assert.equal(src.includes('data-testid="intercity-fare-arrival-note">{at(\'' + SENTENCE + '\')}</'), true, 'the sentence is on the row')
  assert.equal(/بتتحفظ دلوقتي/.test(src), false, 'it does not claim a save that has not happened')
  assert.equal((src.match(/data-testid="intercity-fare-arrival-note"/g) || []).length, 1, 'one note, not one per field')
})

test('the note is below the source link and the read date, not pinned to the currency', () => {
  const at = s => src.indexOf(s)
  const currency = at('currency:e.target.value')
  const source = at("aria-label={at('مصدر التعديل HTTPS')}")
  const readDate = at("aria-label={at('تاريخ قراءة المصدر')}")
  const note = at('data-testid="intercity-fare-arrival-note"')
  const review = at(">{at('مراجعة تعديل السجل')}<")
  for (const [name, value] of Object.entries({ currency, source, readDate, note, review })) assert.ok(value > -1, name + ' is on the form')
  assert.ok(currency < source && source < readDate, 'the fare block runs currency, source, read date')
  assert.ok(readDate < note, 'the condition comes before the note')
  assert.ok(note < review, 'the note comes before the review button')
  assert.ok(src.slice(currency, note).includes('مصدر التعديل HTTPS'), 'the note is not pinned to the currency field')
})

test('the note is inside the fare guard, so a hub row does not claim a fare it cannot hold', () => {
  assert.equal(src.includes('<=FARE_IN_APP_AFTER_BUILD&&<p className="text-xs leading-5 text-slate-600 dark:text-slate-300" data-testid="intercity-fare-arrival-note">{at(\'' + SENTENCE + '\')}'), true, 'the note renders only for an intercity row')
})

test('it stops once a published build carries the fare', () => {
  assert.match(src, /const FARE_IN_APP_AFTER_BUILD=405/, 'the last build without the fare is named')
  assert.match(src, /\{!isHub&&Number\(publishedBuild\)>0&&Number\(publishedBuild\)<=FARE_IN_APP_AFTER_BUILD&&/, 'the note needs a known published build, and one that predates the fare')
})

test('the published build reaches the editor from the settings the dashboard already read', () => {
  assert.match(admin, /<AdminTransit go=\{go\} publishedBuild=\{latestBuild\} lang=\{lang\}\/>/, 'the dashboard hands over the published build')
  assert.match(transit, /export default function AdminTransit\(\{go,publishedBuild,lang='ar'\}\)/, 'the transit screen takes it')
  assert.match(transit, /collectionName="intercityData" label=\{at\('سجلات السفر وسوبر جيت'\)\} publishedBuild=\{publishedBuild\}/, 'and passes it to the intercity editor')
})
