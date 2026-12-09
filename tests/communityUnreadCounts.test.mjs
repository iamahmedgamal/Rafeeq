import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/AdminCommunity.jsx', import.meta.url), 'utf8')
test('community tab labels and list counts print a number only after the data was read', () => {
  assert.doesNotMatch(src, /dataLoaded\?[^:]*:'\.\.\.'/)
  assert.match(src, /`البوستات\$\{counts\?` \(\$\{counts\.posts\} إجمالي\)`:''\}`/, 'the tab shows the server total, named as a total')
  assert.match(src, /loadedAt\.posts\?posts\.length:'لسه ما اتقرأتش'/)
  assert.match(src, /\{loadedAt\.reports&&<p title="80 في الدفعة/, 'the report page line waits for that list')
})

test('the legacy report count waits for the read and a profile without a post counter prints no number', () => {
  assert.match(src, /المعروض بحد أقصى 30\{loadedAt\.reports\?` \(\$\{legacyReports\.length\}\)`:''\}/)
  assert.doesNotMatch(src, /pr\.postsCount \|\| 0/)
  assert.match(src, /Number\.isFinite\(pr\.postsCount\)/)
})
