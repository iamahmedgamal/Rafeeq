import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/admin/AdminOverview.jsx', import.meta.url), 'utf8')

test('the closing counts name an unread source instead of printing a dash', () => {
  assert.match(src, /سجلات التطبيق المحمّلة: \{d\.usersLoaded\?fmtNum\(users\.length\):'لسه ما اتقرأتش'\}/)
  assert.match(src, /الإجمالي المحفوظ: \{total==null\?'لسه ما اتقراش':fmtNum\(total\)\}/)
})

test('no bare fmtNum(null) dash is left in the closing line', () => {
  assert.doesNotMatch(src, /سجلات التطبيق المحمّلة: \{fmtNum\(d\.usersLoaded\?users\.length:null\)\}/)
})
