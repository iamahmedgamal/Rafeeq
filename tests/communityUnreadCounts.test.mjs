import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminCommunity.jsx', import.meta.url), 'utf8')
test('community tab labels and list counts print a number only after the data was read', () => {
  assert.doesNotMatch(src, /dataLoaded\?[^:]*:'\.\.\.'/)
  assert.match(src, /`البوستات\$\{dataLoaded\?` \(\$\{posts\.length\} محمّل\)`:''\}`/, 'the count says it is what is loaded')
  assert.match(src, /dataLoaded\?posts\.length:'لسه ما اتقرأتش'/)
  assert.match(src, /\{dataLoaded&&<p title="80 في الدفعة/, 'the report count waits for the read')
})

test('the legacy report count waits for the read and a profile without a post counter prints no number', () => {
  assert.match(src, /المعروض بحد أقصى 30\{dataLoaded\?` \(\$\{legacyReports\.length\}\)`:''\}/)
  assert.doesNotMatch(src, /pr\.postsCount \|\| 0/)
  assert.match(src, /Number\.isFinite\(pr\.postsCount\)/)
})
