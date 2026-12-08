import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const ai = readFileSync(new URL('../src/admin/AdminAI.jsx', import.meta.url), 'utf8')
const dir = readFileSync(new URL('../src/admin/userDirectory.js', import.meta.url), 'utf8')

test('every assistant conversation read is one page of 20', () => {
  assert.ok(ai.includes('export const CONV_PAGE = 20'))
  for (const bad of ['limit(200)', 'limit(150)', 'limit(151)', 'limit(500)', 'limit: 150']) {
    assert.equal(ai.includes(bad), false, bad + ' still asks for more than a page')
  }
  assert.equal((ai.match(/limit\(CONV_PAGE/g) || []).length, 4, 'all four direct reads use the page size')
  assert.ok(ai.includes('limit: CONV_PAGE'), 'the server call asks for one page too')
})

test('the list still moves forward instead of stopping at 20', () => {
  assert.ok(ai.includes('startAfter(next)'), 'the recent list keeps its cursor')
  assert.ok(ai.includes('allCursor'), 'the all-records scope keeps its cursor')
  assert.ok(ai.includes('before: more ? next :'), 'the server call keeps its before cursor')
  assert.ok(ai.includes('شوف المزيد'), 'a visible control loads the next page')
})

test('search is asked of the server, not filtered out of a bulk fetch', () => {
  assert.ok(ai.includes('q: search'), 'the search term goes to the server')
  assert.equal(ai.includes('limit(search ? 500 : 150)'), false, 'no bulk fetch for a search')
})

test('the dashboard user directory reads 25 rows at a time', () => {
  assert.ok(dir.includes('USER_DIRECTORY_PAGE=25'))
})
