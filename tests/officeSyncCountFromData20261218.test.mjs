import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { OFFICE_TOTAL, OFFICE_COUNTS } from '../src/data/officesIndex.js'
import { ADMIN_EN } from '../src/admin/adminI18n.js'

// 18 Dec 2026: the office-sync card stated «4444 مكتب» as a literal inside the dictionary, so the panel
// would keep saying 4444 after the directory grew — and the coordinate work is changing those rows today.
// The number now comes from OFFICE_TOTAL, and these guards fail if a literal comes back.
const sync = fs.readFileSync(new URL('../src/admin/OfficeCatalogSync.jsx', import.meta.url), 'utf8')
const dict = fs.readFileSync(new URL('../src/admin/adminI18nCatalogImport.js', import.meta.url), 'utf8')

test('the count is the data, not a literal', () => {
  assert.ok(OFFICE_TOTAL > 0)
  assert.equal(Object.values(OFFICE_COUNTS).reduce((a, b) => a + b, 0), OFFICE_TOTAL, 'the per-category counts still add up to the total')
  assert.match(sync, /import \{ OFFICE_TOTAL \} from '\.\.\/data\/officesIndex\.js'/)
  assert.equal((sync.match(/fmtNum\(OFFICE_TOTAL, ?lang\)/g) || []).length, 2, 'both sentences take the total from the data')
  assert.doesNotMatch(sync, /4444/, 'no hardcoded total in the screen')
  assert.doesNotMatch(dict, /4444/, 'no hardcoded total in the dictionary')
})

test('both sentences have English entries and keep the placeholder', () => {
  const keys = ['{total} مكتب في التطبيق بيتحوّلوا لمستند لكل مكتب في قاعدة البيانات. المزامنة بتضيف اللي ناقص وتحدّث اللي اتغيّر، ومش بتحذف حاجة.',
    'هيقرا دليل المكاتب المدمج ({total}) ويكتب سجل لكل مكتب في `officesDirectory`: اللي مش موجود بيتضاف، واللي اتغيّر محتواه بيتحدّث، واللي مطابق بيتخطّى.']
  for (const k of keys) {
    assert.ok(ADMIN_EN[k], 'missing English for: ' + k.slice(0, 40))
    assert.match(ADMIN_EN[k], /\{total\}/, 'the English keeps the placeholder')
    assert.doesNotMatch(ADMIN_EN[k], /4444/, 'the English carries no literal total')
  }
})
