// A member with more than 500 rows in one collection could not delete their account at all. runQuery asked for 501
// rows and then refused anything above 500 ("Deletion scope exceeds safe limit"), so the request sat in the queue as
// failed and the daily retry failed the same way - 500 tickets deleted fine, 501 never did (measured with the deletion
// harness). The cap was protecting the batch size; the query now pages instead, and the cap stays on the total.
import assert from 'node:assert/strict'
import test from 'node:test'

import { runQuery } from '../api/account.js'

const root = 'projects/test/databases/(default)/documents'
const base = `https://firestore.googleapis.com/v1/${root}`
const response = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body })

function pagedFetch(total) {
  const docs = Array.from({ length: total }, (_, i) => ({ name: `${root}/tickets/t${String(i).padStart(4, '0')}` }))
  const pages = []
  const fetcher = async (url, opts = {}) => {
    const q = JSON.parse(opts.body).structuredQuery
    const limit = Number(q.limit) || 0
    const offset = Number(q.offset) || 0
    const slice = docs.slice(offset, offset + limit)
    pages.push({ limit, offset, returned: slice.length })
    return response([...slice.map(document => ({ document })), { readTime: '2026-11-25T00:00:00Z', done: true }])
  }
  return { fetcher, pages, docs }
}

test('501 rows are read to the end instead of refused', async () => {
  const { fetcher, pages } = pagedFetch(501)
  const rows = await runQuery(base, {}, 'tickets', 'uid', 'EQUAL', 'u', false, '', fetcher)
  assert.equal(rows.length, 501)
  assert.ok(pages.length > 1, `paged, not one shot: ${JSON.stringify(pages)}`)
  assert.ok(pages.every(p => p.limit <= 500), 'each page stays inside the read budget')
})

test('the runaway brake still stops a scope far above any real account', async () => {
  const { fetcher } = pagedFetch(26000)
  await assert.rejects(
    runQuery(base, {}, 'tickets', 'uid', 'EQUAL', 'u', false, '', fetcher),
    /Deletion scope exceeds safe limit/
  )
})

test('a page with a foreign document is still refused', async () => {
  const fetcher = async () => response([{ document: { name: 'projects/other/databases/(default)/documents/tickets/t' } }, { readTime: '2026-11-25T00:00:00Z' }])
  await assert.rejects(runQuery(base, {}, 'tickets', 'uid', 'EQUAL', 'u', false, '', fetcher))
})
