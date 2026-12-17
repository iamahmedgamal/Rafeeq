import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const src = readFileSync(new URL('../src/admin/AdminCardsStudio.jsx', import.meta.url), 'utf8')

// The restore review opened on a raw version UUID and printed the publish stamp as a raw ISO string, right under a log
// that had already learned to show a Cairo date and a short name.
test('the restore review names the version instead of opening on its uuid', () => {
  assert.match(src, /review\?\.restore\?<><bdi className="block font-bold">\{versionName\(\{ id: review\.restore/, 'the review leads with the version name')
  assert.match(src, /<summary className="cursor-pointer select-none">\{at\('المعرّف الخام'\)\}<\/summary><bdi className="block break-all">\{review\.restore\}<\/bdi>/, 'the raw id stays folded for support')
})

test('the restore review dates the version the way the log does', () => {
  assert.match(src, /تاريخ الإصدار:'.*?\} <bdi className="block">\{history\.find\(row=>row\.id===review\.restore\)\?\.publishedAt\?versionWhen\(/, 'the date goes through versionWhen')
  assert.equal(/تاريخ الإصدار:'.*?\} <bdi className="block">\{history\.find\(row=>row\.id===review\.restore\)\?\.publishedAt\|\|/.test(src), false, 'no raw stamp printed straight from the document')
})
