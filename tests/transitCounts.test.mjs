// Headings on the transit screen printed «0 محمّل» before the read landed and after it failed.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminTransit.jsx', import.meta.url), 'utf8')
test('the route and report headings take their count from the read state', () => {
  assert.ok(!src.includes('({routes.length} محمّل)'))
  assert.ok(!src.includes('({reports.length} محمّل)'))
  assert.match(src, /at\('اقتراحات الخطوط'\)\} \(\{loadedCount\(pages\.routes,routes\.length,lang\)\}\)/)
  assert.match(src, /at\('بلاغات الخطوط'\)\} \(\{loadedCount\(pages\.reports,reports\.length,lang\)\}\)/)
})
test('an unread page says it was not read, a loading page says it is loading', () => {
  const fn = src.match(/const loadedCount=\(page,rows,lang='ar'\)=>[^\n]+/)[0]
  const loadedCount = new Function('adminText', fn.replace('export ', '') + '; return loadedCount')((lang, ar, vars) => lang === 'en' ? ar.replace('{n} محمّل', '{n} loaded').replace('ما اتقرتش', 'Not read').replace('بتتقرا', 'Reading').replace('{n}', vars?.n) : ar.replace('{n}', vars?.n))
  assert.equal(loadedCount({ state: 'ready' }, 3), '3 محمّل')
  assert.equal(loadedCount({ state: 'ready' }, 0), '0 محمّل', 'a read that found nothing is a real zero')
  assert.equal(loadedCount({ state: 'loading' }, 0), 'بتتقرا')
  assert.equal(loadedCount({ state: 'idle' }, 0), 'بتتقرا')
  assert.equal(loadedCount({ state: 'error' }, 0), 'ما اتقرتش')
  assert.equal(loadedCount({ state: 'error' }, 5), '5 محمّل', 'rows from an earlier read still count')
})
test('the count follows the dashboard language', () => {
  const fn = src.match(/const loadedCount=\(page,rows,lang='ar'\)=>[^\n]+/)[0]
  const loadedCount = new Function('adminText', fn.replace('export ', '') + '; return loadedCount')((lang, ar, vars) => lang === 'en' ? ar.replace('{n} محمّل', '{n} loaded').replace('ما اتقرتش', 'Not read').replace('بتتقرا', 'Reading').replace('{n}', vars?.n) : ar.replace('{n}', vars?.n))
  assert.equal(loadedCount({ state: 'ready' }, 3, 'en'), '3 loaded')
  assert.equal(loadedCount({ state: 'error' }, 0, 'en'), 'Not read')
})
