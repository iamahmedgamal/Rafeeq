import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import MAP from '../src/data/serviceSourceMap.js'

// Ahmed, 9 Dec: the screen said «كل سطر معاه تاريخ قراءة صفحته» while every collapsed row showed a service and a
// host only. The date now sits in the row; this test keeps it there and keeps the data behind it complete.
test('every source row carries the day its page was read', () => {
  const src = readFileSync('src/components/SourcesPage.jsx', 'utf8')
  assert.match(src, /data-testid="sources-row-date"/, 'the collapsed row stopped printing the read date')
  const services = (MAP && MAP.services) || {}
  const missing = []
  for (const [id, entry] of Object.entries(services)) {
    const page = entry && entry.page
    if (!page || !/^https:\/\//.test(String(page.url || ''))) continue
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(page.readDate || ''))) missing.push(id)
  }
  assert.deepEqual(missing, [], 'a page is linked with no day it was read')
})
