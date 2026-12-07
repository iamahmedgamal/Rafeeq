import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminCommunity.jsx', import.meta.url), 'utf8')
test('community tab labels and list counts print a number only after the data was read', () => {
  assert.doesNotMatch(src, /dataLoaded\?[^:]*:'\.\.\.'/)
  assert.match(src, /`البوستات\$\{dataLoaded\?` \(\$\{posts\.length\}\)`:''\}`/)
  assert.match(src, /dataLoaded\?posts\.length:'لسه ما اتقرأتش'/)
  assert.match(src, /البلاغات لسه ما اتقرأتش/)
})
