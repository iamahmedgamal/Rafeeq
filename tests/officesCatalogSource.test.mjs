import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { OFFICE_PAGE_LIMIT, mergeOfficeRows, officeSliceFilters, officeSliceText } from '../src/utils/officeCatalogSource.js'

const office = (id, extra = {}) => ({ id, cat: 'civil', group: 'الجيزة', name: `مكتب ${id}`, ...extra })

// The read filters a slice. Equality only: a composite index would have to be deployed before the app could read
// anything, and a read that needs a deploy nobody planned is a read that fails in production.
test('a slice read filters by category, and by governorate only when one is chosen', () => {
  assert.deepEqual(officeSliceFilters({ cat: 'health' }), [{ field: 'cat', value: 'health' }])
  assert.deepEqual(officeSliceFilters({ cat: 'health', governorate: 'الجيزة' }), [
    { field: 'cat', value: 'health' },
    { field: 'governorate', value: 'الجيزة' }
  ])
})

test('an empty governorate is the whole category, not a filter on the empty string', () => {
  assert.deepEqual(officeSliceFilters({ cat: 'tax', governorate: '' }), [{ field: 'cat', value: 'tax' }])
  assert.deepEqual(officeSliceFilters({ cat: 'tax', group: '' }), [{ field: 'cat', value: 'tax' }])
})

// The slice filter must never go back to the source's group column: it is not a governorate column.
test('the slice filter names the governorate field', () => {
  assert.deepEqual(officeSliceFilters({ cat: 'health', group: 'الجيزة' }), [
    { field: 'cat', value: 'health' },
    { field: 'governorate', value: 'الجيزة' }
  ])
})

test('paging never duplicates an office that arrived on an earlier page', () => {
  const first = [office('a'), office('b')]
  const second = [office('b'), office('c')]
  assert.deepEqual(mergeOfficeRows(first, second).map(row => row.id), ['a', 'b', 'c'])
})

test('a row with no id is dropped instead of becoming a duplicate key', () => {
  assert.deepEqual(mergeOfficeRows([{ name: 'بلا معرّف' }, office('a')]).map(row => row.id), ['a'])
})

test('a page limit that is a page, not the whole directory', () => {
  assert.ok(OFFICE_PAGE_LIMIT > 0 && OFFICE_PAGE_LIMIT < 477, 'the largest natural slice must fit one page')
})

test('the screen names a read that has not happened yet instead of showing zero', () => {
  assert.equal(officeSliceText({ state: 'idle', loaded: 0 }), 'لسه ما اتقرأش دليل المكاتب')
  assert.match(officeSliceText({ state: 'loading', loaded: 0 }), /جاري قراءة/)
})

// An empty collection is a successful read of nothing, not a failure. Saying "the read failed" there would be a
// false alarm on every offices section until the collection is seeded.
test('an empty server catalog is stated as an empty catalog, not a failed read', () => {
  const text = officeSliceText({ state: 'empty', loaded: 4444, bundle: true })
  assert.match(text, /لسه ما اتعبّاش/)
  assert.doesNotMatch(text, /فشلت/)
})

test('a failed read says the shown rows came from the bundle', () => {
  assert.match(officeSliceText({ state: 'failed', loaded: 120, bundle: true }), /النسخة المدمجة/)
})

test('the loaded slice and the server total are separate numbers', () => {
  const text = officeSliceText({ state: 'ready', loaded: 217, total: 4444, more: true })
  assert.match(text, /217 مكتب في الشريحة دي/)
  assert.match(text, /4444 مكتب على الخادم/)
  assert.match(text, /فيه دفعة تانية/)
  assert.match(text, /المعروض من الخادم/)
})

test('a search is named as a search of this slice, not of the directory', () => {
  assert.match(officeSliceText({ state: 'ready', loaded: 60, searching: true }), /البحث في الشريحة المحمّلة بس/)
  assert.doesNotMatch(officeSliceText({ state: 'ready', loaded: 60 }), /البحث في الشريحة/)
})

// Text check: the bundle must stay a fallback. If it goes back to being the source, the directory is shipped data
// again and the dashboard cannot change it.
test('the screen reads the collection first and keeps the bundle for a failed read', () => {
  const src = fs.readFileSync(new URL('../src/components/OfficesDirectory.jsx', import.meta.url), 'utf8')
  assert.match(src, /getDocsFromServer\(query\(collection\(db,'officesDirectory'\)/)
  assert.match(src, /const loadBundle=\(\)=>import\('\.\.\/data\/officesDirectory'\)/, 'the bundle import lives in the fallback loader')
  const catchAt = src.indexOf('}catch{', src.indexOf("collection(db,'officesDirectory')"))
  assert.ok(catchAt > 0, 'the read has a failure path')
  assert.ok(src.slice(catchAt, catchAt + 400).includes('loadBundle()'), 'the failure path is what loads the bundle')
  assert.doesNotMatch(src, /^import .*data\/officesDirectory/m, 'the directory must not be a static import again')
})
