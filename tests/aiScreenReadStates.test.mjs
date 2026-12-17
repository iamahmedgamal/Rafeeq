// The assistant screen's read states: a value slot that has not been read must say so, a search that only saw the
// loaded rows must say so, and the export button must name how many rows it will write.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/admin/AdminAI.jsx', import.meta.url), 'utf8')

test('the request total names its unread state instead of printing a dash', () => {
  assert.match(panel, /label=\{at\('طلبات مسجلة خلال 7 أيام'\)\} value=\{usage == null \? at\('لسه ما اتقرأش'\) : fmtNum\(usage\.total, lang\)\}/)
  assert.match(panel, /label=\{at\('طلبات مسجلة خلال 7 أيام'\)\}[\s\S]{0,200}foot=\{usage == null \? at\('العدد لسه ما اتقرأش'\)/)
})

test('a search with no hits says how many loaded rows it looked at', () => {
  assert.ok(panel.includes('محادثة محمّلة بس، مش السجل كله'), 'the empty state must not imply the whole record was searched')
  assert.match(panel, /convScope === 'all' \|\| direct \? at\('البحث هنا في \{n\} محادثة محمّلة بس، مش السجل كله\. جرّب كلمة تانية\.', \{ n: fmtNum\(\(convs \|\| \[\]\)\.length, lang\) \}\)/)
})

test('the export button names the number of rows in the file', () => {
  assert.match(panel, /CSV\$\{shown\.length \? ` \(\$\{fmtNum\(shown\.length, lang\)\}\)` : ''\}/)
})

test('a retry never sets busy while a conversation read holds the lock', () => {
  assert.match(panel, /const retryConversations = async \(\) => \{\s*\n\s*if \(convReadLock\.current\) return\s*\n\s*setBusy\(true\)/)
})
