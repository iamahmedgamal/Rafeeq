import test from 'node:test'
import assert from 'node:assert/strict'
import { time12, prayerCardSpec, pricesCardSpec, stepsCardSpec, validateSpec, MAX_ROWS } from '../src/utils/shareCardSpecs.js'
import { buildReport, REPORT_MAX, REPORT_TICKET_KEYS } from '../src/utils/reportDraft.js'
import { readFileSync } from 'node:fs'

test('time12 converts HH:mm and rejects bad input', () => {
  assert.equal(time12('04:52'), '4:52 ص'); assert.equal(time12('12:05'), '12:05 م'); assert.equal(time12('00:10'), '12:10 ص'); assert.equal(time12('23:59'), '11:59 م')
  for (const bad of ['', '25:00', '4:5', 'abc', null]) assert.equal(time12(bad), '')
})
test('prayer card: only valid times, no personal fields', () => {
  const s = prayerCardSpec({ times: { fajr: '04:52', dhuhr: '11:50', asr: 'x', isha: '18:40' }, dateLabel: 'الخميس 26 نوفمبر', place: 'القاهرة' })
  assert.deepEqual(s.rows.map(r => r.label), ['الفجر', 'الظهر', 'العشاء'])
  assert.equal(s.subtitle, 'القاهرة')
  assert.deepEqual(Object.keys(s).sort(), ['footnote', 'rows', 'subtitle', 'tag', 'title'])
})
test('prices card: drops incomplete rows, shows as-of and source', () => {
  const s = pricesCardSpec({ rows: [{ label: 'دولار', value: '48.50 ج.م' }, { label: 'ذهب عيار 21', value: '' }, { label: '', value: '1' }], asOf: '5:30 م', source: 'البنك' })
  assert.equal(s.rows.length, 1); assert.match(s.subtitle, /آخر تحديث: 5:30 م/); assert.match(s.subtitle, /المصدر: البنك/)
})
test('steps card numbers rows', () => {
  const s = stepsCardSpec({ title: 'استخراج بطاقة', steps: ['ا', ' ', 'ب'] })
  assert.deepEqual(s.rows.map(r => r.value), ['1', '2']); assert.ok(s.rows.every(r => r.numbered))
})
test('validateSpec refuses empty cards and caps rows', () => {
  assert.equal(validateSpec(null).ok, false); assert.equal(validateSpec({ title: 'x', rows: [] }).reason, 'no-rows'); assert.equal(validateSpec({ rows: [{ label: 'a' }] }).reason, 'no-title')
  const many = validateSpec({ title: 't', rows: Array.from({ length: 12 }, (_, i) => ({ label: 'r' + i, value: '1' })) })
  assert.equal(many.spec.rows.length, MAX_ROWS); assert.equal(many.spec.truncated, true)
})
test('buildReport trims, caps, validates kind', () => {
  assert.equal(buildReport({ text: '  ' }).ok, false); assert.equal(buildReport({ text: 'abc' }).reason, 'short')
  const r = buildReport({ text: 'x'.repeat(2000), kind: 'zzz', appVersion: '2.10.13' })
  assert.equal(r.payload.text.length, REPORT_MAX); assert.equal(r.payload.kind, 'info'); assert.equal(r.payload.appVersion, '2.10.13')
  assert.deepEqual(Object.keys(r.payload).sort(), ['appVersion', 'kind', 'text'])
})

import { appPricesCardSpec, cairoStamp } from '../src/utils/shareCardSpecs.js'
// Fixtures follow the app's real shapes: pound unit is 'EGP', karats 'EGP/g'; fx snapshot has rates, effectiveAt, updatedAt.
const goldRow = (slug, sell, observedAt = '2026-11-26T14:05:00Z', name = 'iSagha', unit = slug === 'gold-pound' ? 'EGP' : 'EGP/g') => ({ slug, unit, observedAt, sellers: [{ name, sell }] })
const fx = (USD = 48.5, EUR = 56.2, eff = '2026-11-26T14:20:00Z') => ({ rates: { USD, EUR }, effectiveAt: { USD: eff, EUR: eff }, updatedAt: eff })
test('appPricesCardSpec: fx + gold pound + 24/21/18, in order, units per the app', () => {
  const s = appPricesCardSpec({ rates: fx(), gold: { rows: [goldRow('gold-21k', 4520), goldRow('gold-pound', 36160), goldRow('gold-18k', 3874), goldRow('gold-24k', 5166)] } })
  assert.deepEqual(s.rows.map(r => r.label), ['دولار أمريكي', 'يورو', 'الجنيه الدهب (للجنيه)', 'عيار 24 (للجرام)', 'عيار 21 (للجرام)', 'عيار 18 (للجرام)'])
  assert.equal(s.rows[0].value, '48.50 ج.م'); assert.equal(s.rows[2].value, '36,160 ج.م')
  assert.ok(s.rows.length <= 9); assert.match(s.subtitle, /آي صاغة/); assert.match(s.subtitle, /آخر تحديث: 26\/11 4:05 م/)
  assert.equal(s.footnote.length, 2)
})
test('appPricesCardSpec: skips missing, non-iSagha, invalid and wrong-unit values; oldest timestamp wins; stale flagged', () => {
  const s = appPricesCardSpec({ rates: { rates: { USD: 48.5, EUR: 'x' }, effectiveAt: { USD: '2026-11-26T10:00:00Z' } }, gold: { rows: [goldRow('gold-24k', 5166, '2026-11-26T12:00:00Z'), goldRow('gold-21k', 4520, '2026-11-26T14:00:00Z', 'other'), goldRow('gold-18k', -1), goldRow('gold-pound', 9, undefined, 'iSagha', 'EGP/g')] }, goldStale: true })
  assert.deepEqual(s.rows.map(r => r.label), ['دولار أمريكي', 'عيار 24 (للجرام)'])
  assert.match(s.subtitle, /12:00 م/); assert.match(s.subtitle, /آخر بيانات متاحة/)
  assert.equal(appPricesCardSpec({}).rows.length, 0)
})
test('fx time: the oldest of the shown currencies is used, falling back to updatedAt', () => {
  const s = appPricesCardSpec({ rates: { rates: { USD: 50, EUR: 55 }, effectiveAt: { USD: '2026-11-26T14:00:00Z', EUR: '2026-11-26T12:00:00Z' }, updatedAt: '2026-11-26T09:00:00Z' } })
  assert.match(s.subtitle, /2:00 م/)
  const t = appPricesCardSpec({ rates: { rates: { USD: 50 }, updatedAt: '2026-11-26T09:00:00Z' } })
  assert.match(t.subtitle, /11:00 ص/); assert.equal(t.footnote.length, 1); assert.equal(appPricesCardSpec({ rates: { rates: { USD: 50 }, updatedAt: '2026-11-26T09:00:00Z' }, fxStale: true }).subtitle.includes('آخر بيانات متاحة'), true)
})
test('cairoStamp', () => { assert.equal(cairoStamp('2026-11-26T14:05:00Z'), '26/11 4:05 م'); assert.equal(cairoStamp('bad'), '') })

test('the report payload only carries fields the tickets create rule accepts', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const block = rules.slice(rules.indexOf('match /tickets/{id}'))
  const m = /allow create:[\s\S]*?keys\(\)\.hasOnly\(\[([^\]]+)\]\)/.exec(block)
  assert.ok(m, 'tickets create rule with hasOnly() not found in firestore.rules')
  const allowed = new Set(m[1].split(',').map(x => x.trim().replace(/^'|'$/g, '')))
  const r = buildReport({ text: 'السعر مش محدث', kind: 'bug', appVersion: '2.10.13' })
  assert.equal(r.ok, true)
  assert.deepEqual(Object.keys(r.payload).sort(), [...REPORT_TICKET_KEYS].sort())
  for (const k of Object.keys(r.payload)) assert.ok(allowed.has(k), `ticket rule rejects the report field "${k}"`)
})
