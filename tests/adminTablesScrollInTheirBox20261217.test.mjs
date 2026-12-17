// 2026-12-17: two dashboard screens laid the whole page out 605px wide on a 390px phone, so about half of the
// content sat off-screen and nothing scrolled. The cause was a plain <table> outside any scroll box: a table is as
// wide as its rows want, and it drags the page with it. DataTable already wraps its own table in `overflow-x-auto`;
// this keeps every other table in src/admin on the same rule, so the next one cannot arrive silently.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

const dir = new URL('../src/admin/', import.meta.url)
const files = readdirSync(dir).filter(name => /\.jsx$/.test(name)).sort()

const offenders = []
let tables = 0
for (const name of files) {
  const src = readFileSync(new URL(name, dir), 'utf8')
  let from = 0
  for (;;) {
    const at = src.indexOf('<table', from)
    if (at < 0) break
    tables++
    from = at + 6
    // the wrapper is the element that opens just before the table: look back far enough to see its className
    const before = src.slice(Math.max(0, at - 400), at)
    if (!before.includes('overflow-x-auto')) {
      offenders.push(`${name}:${src.slice(0, at).split('\n').length}`)
    }
  }
}

test('every dashboard table sits in its own scroll box', () => {
  assert.ok(tables >= 4, `expected the dashboard tables, found ${tables}`)
  assert.deepEqual(offenders, [], 'a table outside overflow-x-auto widens the whole screen on a phone')
})
