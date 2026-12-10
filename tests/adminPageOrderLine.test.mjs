// The page order line has to describe exactly what the screen did: the rows in hand, sorted in the browser, with the
// page number the screen is actually on and the server cursor as the only evidence of another page.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { orderByPriority, orderLine, priorityRank, PRIORITY_ORDER, ATTENTION_ORDER } from '../src/admin/listOrder.js'

test('the order line prints only numbers the screen has', () => {
  assert.equal(orderLine({ page: 1, count: 25, more: true }), 'الترتيب: المستني الأول · صفحة 1 · 25 صف · فيه المزيد')
  assert.equal(orderLine({ page: 3, count: 7, more: false }), 'الترتيب: المستني الأول · صفحة 3 · 7 صف · آخر صفحة')
  assert.equal(
    orderLine({ label: ATTENTION_ORDER, page: 1, count: 50, more: true }),
    'الترتيب: المحتاج انتباه الأول · صفحة 1 · 50 صف · فيه المزيد'
  )
})

test('ranked rows come first, equal ranks keep the server order, unknown status keeps its place at the end', () => {
  const rows = [
    { id: 'a', status: 'closed' },
    { id: 'b', status: 'open' },
    { id: 'c', status: 'answered' },
    { id: 'd', status: 'open' },
    { id: 'e', status: 'something_new' }
  ]
  const out = orderByPriority(rows, { ranks: { open: 0, answered: 1, closed: 2 } })
  assert.deepEqual(out.map(r => r.id), ['b', 'd', 'c', 'a', 'e'])
})

test('a missing status is not a rank of its own', () => {
  assert.equal(priorityRank('', { open: 0 }), Number.MAX_SAFE_INTEGER)
  assert.equal(priorityRank('OPEN', { open: 0 }), 0)
})

test('each of the four tabs sorts the page and prints its own line', () => {
  const files = {
    'src/AdminPromos.jsx': [/orderByPriority\(payReqs/, /orderLine\(\{ page: cursors\.length \+ 1/],
    'src/admin/AdminProducts.jsx': [/orderByPriority\(products/, /ATTENTION_ORDER/],
    'src/AdminCommunity.jsx': [/orderByPriority\(reports/, /orderLine\(\{ page: reportPage/],
    'src/AdminDesk.jsx': [/orderByPriority\(list,/, /orderLine\(\{ page: listPage/]
  }
  for (const [file, patterns] of Object.entries(files)) {
    const source = fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8')
    assert.match(source, /from '\.\/(admin\/)?listOrder'/, file + ' uses the shared order helper')
    for (const pattern of patterns) assert.match(source, pattern, file + ' ' + pattern)
  }
})

test('the attention label is not reused on a tab that has waiting states', () => {
  const promos = fs.readFileSync(new URL('../src/AdminPromos.jsx', import.meta.url), 'utf8')
  const desk = fs.readFileSync(new URL('../src/AdminDesk.jsx', import.meta.url), 'utf8')
  const community = fs.readFileSync(new URL('../src/AdminCommunity.jsx', import.meta.url), 'utf8')
  for (const source of [promos, desk, community]) assert.ok(!source.includes('ATTENTION_ORDER'))
  assert.equal(PRIORITY_ORDER, 'الترتيب: المستني الأول')
})
