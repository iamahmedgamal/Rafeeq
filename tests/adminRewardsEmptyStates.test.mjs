import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

// Two forms sit above the list and are locked until the catalog read answers, and the page said nothing about
// that next to them: the only loading line was in the list card further down. The two lists also printed
// nothing at all when they were empty, so a card with no rows could be empty, unread or failed.
const source = readFileSync(new URL('../src/admin/AdminRewards.jsx', import.meta.url), 'utf8')

test('the locked forms say why they are locked, at the top', () => {
  // Changed on purpose: the line used to narrate the load («جاري تحميل المكافآت من الخادم…»). It now names the
  // state in the house wording and still says why the forms are closed.
  assert.match(source, /source==='loading'&&<p role="status"[^>]*>\{at\('لسه ما اتقرأش: مكافآت المتجر\. الفورمين مقفولين/)
  assert.match(source, /source==='error'&&<p role="status"[^>]*>\{at\('المكافآت مش مقروءة من الخادم، فالفورمين مقفولين/)
})

test('an empty rewards list says it is empty only after a read', () => {
  assert.match(source, /source==='ready'&&!rows\.length&&<p[^>]*>\{at\('مفيش مكافآت متسجلة لحد الآن\.'\)\}/)
})

test('an empty redemptions card says it is empty only after a read', () => {
  assert.match(source, /source==='ready'&&!redemptions\.length&&<p[^>]*>\{at\('مفيش عمليات استبدال مسجلة لحد الآن\.'\)\}/)
})
