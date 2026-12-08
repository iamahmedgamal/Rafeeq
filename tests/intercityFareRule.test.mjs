// A dashboard row may replace a bundled intercity line only when it can stand on its own for the fare it carries:
// a fare, the date it was read, and the https source it was read from. Without them the bundled row stays whole,
// because the app prints a fare only beside its document and date (see fareDisplay.js).
import test from 'node:test'
import assert from 'node:assert/strict'
import { intercityFareClaim, intercityFarePasses, intercityFareProblem, intercityReadDate, intercityFareSource } from '../src/utils/intercityFareRule.js'
import { mergeById } from '../src/utils/refMerge.js'

const TODAY = '2026-12-08'
const bundled = [
  { id: 'ic_gobus_alex', company: 'جو باص', route: 'القاهرة ← الإسكندرية', fare: '280-350 ج', fareVerifiedAt: '2026-12-03', fareSourceUrl: 'https://go-bus.com/en' }
]

test('a row with no fare is not a fare claim and passes', () => {
  assert.equal(intercityFareClaim({ id: 'x', route: 'a ← b' }), false)
  assert.equal(intercityFarePasses({ id: 'x', route: 'a ← b' }, { today: TODAY }), true)
})

test('a fare with its own source and read date passes', () => {
  const row = { id: 'x', fare: '300 ج', fareVerifiedAt: '2026-12-08', fareSourceUrl: 'https://go-bus.com/en' }
  assert.equal(intercityFareClaim(row), true)
  assert.equal(intercityFareSource(row), 'https://go-bus.com/en')
  assert.equal(intercityReadDate(row, TODAY), '2026-12-08')
  assert.equal(intercityFarePasses(row, { today: TODAY }), true)
  assert.equal(intercityFareProblem(row, { today: TODAY }), '')
})

test('a fare carried by an edit passes on the edit source and date', () => {
  const row = { id: 'x', fare: '300 ج', contentEdit: { sourceUrl: 'https://booking.bluebus.com.eg', sourceDate: '2026-12-07' } }
  assert.equal(intercityFarePasses(row, { today: TODAY }), true)
})

test('a fare without a source, without a date, or with a non-https source fails', () => {
  const base = { id: 'x', fare: '300 ج', fareVerifiedAt: '2026-12-08', fareSourceUrl: 'https://go-bus.com/en' }
  assert.equal(intercityFarePasses({ ...base, fareSourceUrl: '' }, { today: TODAY }), false)
  assert.equal(intercityFarePasses({ ...base, fareVerifiedAt: '' }, { today: TODAY }), false)
  assert.equal(intercityFarePasses({ ...base, fareSourceUrl: 'http://go-bus.com/en' }, { today: TODAY }), false)
  assert.equal(intercityFarePasses({ ...base, fareVerifiedAt: '2026-13-40' }, { today: TODAY }), false)
  assert.equal(intercityFarePasses({ ...base, fareVerifiedAt: '2026-12-09' }, { today: TODAY }), false, 'a future date is not a reading')
  assert.match(intercityFareProblem({ ...base, fareSourceUrl: '' }, { today: TODAY }), /مصدرها/)
})

test('a currency without a fare is still a claim, and is held to the same rule', () => {
  assert.equal(intercityFareClaim({ id: 'x', currency: 'EGP' }), true)
  assert.equal(intercityFarePasses({ id: 'x', currency: 'EGP' }, { today: TODAY }), false)
})

test('the merge takes a sourced dated dashboard fare over the bundled one', () => {
  const cloud = [{ id: 'ic_gobus_alex', fare: '310 ج', fareVerifiedAt: '2026-12-08', fareSourceUrl: 'https://go-bus.com/en' }]
  const merged = mergeById(bundled, cloud, { validate: (row, cloud) => intercityFarePasses(cloud || row, { today: TODAY }) })
  assert.equal(merged.length, 1)
  assert.equal(merged[0].fare, '310 ج')
  assert.equal(merged[0].company, 'جو باص', 'the fields the cloud row does not carry keep their bundled value')
})

test('a cloud fare cannot borrow the bundled row\'s source and date', () => {
  // The merged candidate would carry fareVerifiedAt and fareSourceUrl from the bundled row, which is exactly how a
  // dashboard fare with no document of its own would print beside a date it never had.
  const cloud = [{ id: 'ic_gobus_alex', fare: '310 ج' }]
  const merged = mergeById(bundled, cloud, { validate: (row, match) => intercityFarePasses(match || row, { today: TODAY }) })
  assert.equal(merged[0].fare, '280-350 ج')
})

test('a dashboard fare with no source falls back to the bundled row, not to nothing', () => {
  const cloud = [{ id: 'ic_gobus_alex', fare: '310 ج' }]
  const merged = mergeById(bundled, cloud, { validate: (row, cloud) => intercityFarePasses(cloud || row, { today: TODAY }) })
  assert.equal(merged.length, 1)
  assert.equal(merged[0].fare, '280-350 ج', 'the sourced bundled fare stays on screen')
  assert.equal(merged[0].fareVerifiedAt, '2026-12-03')
})

test('an added route with an unsourced fare is not added at all', () => {
  const cloud = [{ id: 'ic_new_route', company: 'شركة', route: 'a ← b', fare: '100 ج' }]
  const merged = mergeById(bundled, cloud, { validate: (row, cloud) => intercityFarePasses(cloud || row, { today: TODAY }) })
  assert.deepEqual(merged.map(row => row.id), ['ic_gobus_alex'])
})

test('a dashboard row that changes only the route still merges', () => {
  const cloud = [{ id: 'ic_gobus_alex', route: 'القاهرة ← الإسكندرية (سموحة)' }]
  const merged = mergeById(bundled, cloud, { validate: (row, cloud) => intercityFarePasses(cloud || row, { today: TODAY }) })
  assert.equal(merged[0].route, 'القاهرة ← الإسكندرية (سموحة)')
  assert.equal(merged[0].fare, '280-350 ج')
})
