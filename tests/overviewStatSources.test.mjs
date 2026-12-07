// Ahmed's rule: every number on the dashboard comes from a named source. Two of them did not. The peak-live figure was
// a max this admin's own tab had seen, kept in localStorage and then written into settings/app as if it were a
// measurement; the daily chart was drawn from a summary saved in the browser with no word about its age.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { cachedSeriesInfo } from '../src/admin/chartSeries.js'

const read = path => fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8')
const admin = read('src/Admin.jsx')
const overview = read('src/admin/AdminOverview.jsx')

test('the dashboard no longer records a peak from this browser', () => {
  assert.doesNotMatch(admin, /localStorage\.setItem\('rfq_peak_live'/, 'a browser-local max must not be kept as a number')
  assert.doesNotMatch(admin, /localStorage\.getItem\('rfq_peak_live'/, 'and must not be read back as one')
  assert.doesNotMatch(admin, /^\s*peakLive,$/m, 'peakLive must not ride into the settings payload')
})

test('the peak reset now clears an old number instead of restarting a counter', () => {
  assert.match(admin, /مسح رقم الذروة القديم/)
  assert.match(admin, /مش من الخادم/)
  assert.match(admin, /لوحة التحكم مابقتش بتسجّل رقم ذروة من المتصفح/)
  // The stored field is still cleared, and the clearing is still audited.
  assert.match(admin, /transaction\.set\(doc\(db,'settings','app'\),\{peakLive:0\},\{merge:true\}\)/)
  assert.match(admin, /action:'reset_peak_live'/)
})

test('the chart cache carries the time its copy was saved', () => {
  const wrap = body => ({ getItem: () => JSON.stringify({ asOf: 1796553492090, series: [{ date: '2026-12-05', events: 4, firstOpens: 2 }], ...body }) })
  assert.equal(cachedSeriesInfo(wrap({})).asOf, 1796553492090)
  assert.equal(cachedSeriesInfo({ getItem: () => null }), null)
})

test('a chart drawn from the saved copy says so, and says when', () => {
  assert.match(overview, /الرسم من نسخة محفوظة في المتصفح من آخر قراءة ناجحة على الخادم، بتاريخ/)
  assert.match(overview, /مش قراءة جديدة/)
  // A copy saved before the timestamp existed still must not pass for a fresh read.
  assert.match(overview, /من غير تاريخ محفوظ/)
})

test('the overview numbers that come from the database still name the database', () => {
  // The presence card reads Firestore and states its sample, its window and its snapshot time.
  const presence = read('src/admin/ManualPresence.jsx')
  assert.match(presence, /مصدر Firestore presence/)
  assert.match(presence, /مش عدد أشخاص ولا ضمان اتصال حي/)
  assert.match(presence, /لقطة:/)
})
