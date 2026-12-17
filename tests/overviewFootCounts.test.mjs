import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('the closing counts name an unread source instead of printing a dash', () => {
  assert.match(src, /at\('سجلات التطبيق المحمّلة: \{loaded\} · الإجمالي المحفوظ: \{total\}\.', \{ loaded: d\.usersLoaded \? fmtNum\(users\.length\) : at\('لسه ما اتقرأتش'\), total: total == null \? at\('لسه ما اتقراش'\) : fmtNum\(total\) \}\)/)
  assert.match(src, /total: total == null \? at\('لسه ما اتقراش'\) : fmtNum\(total\)/)
})

test('no bare fmtNum(null) dash is left in the closing line', () => {
  assert.doesNotMatch(src, /سجلات التطبيق المحمّلة: \{fmtNum\(d\.usersLoaded\?users\.length:null\)\}/)
})
