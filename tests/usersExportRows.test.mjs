import test from 'node:test'
import assert from 'node:assert/strict'
import { USER_EXPORT_HEADERS, publicUserRow } from '../src/admin/reportExport.js'

// The export used to hand a reader «google.com» and «android» under Arabic headers. The words the screen shows come
// first now, with the provider and platform ids in their own named columns beside them, and the version standing alone
// because its id and its words are the same.

test('every row lines up with the headers', () => {
  const rows = [
    publicUserRow({ provider: 'google.com', platform: 'android', appVersion: '2.9.0' }),
    publicUserRow({}),
    publicUserRow({ provider: 'anonymous', platform: 'web', appVersion: 'v2.8.1' })
  ]
  for (const row of rows) assert.equal(row.length, USER_EXPORT_HEADERS.length)
})

test('the readable words come first and the ids keep their own columns', () => {
  assert.deepEqual(publicUserRow({ provider: 'google.com', platform: 'android', appVersion: '2.9.0' }),
    ['Google', 'google.com', 'Android', 'android', '2.9.0'])
  assert.deepEqual(publicUserRow({ provider: 'password', platform: 'ios', appVersion: 'v2.9.0' }),
    ['بريد وكلمة سر', 'password', 'iPhone', 'ios', 'v2.9.0'])
})

test('an unknown provider is blank in both columns, not a guessed label', () => {
  assert.deepEqual(publicUserRow({ provider: 'twitter', platform: 'unknown', appVersion: 'x' }), ['', '', 'غير معروف', 'unknown', ''])
})

test('the version has no id column because it is the same word', () => {
  assert.ok(!USER_EXPORT_HEADERS.some(h => h.includes('معرّف الإصدار')))
  assert.ok(USER_EXPORT_HEADERS.includes('معرّف طريقة التسجيل'))
  assert.ok(USER_EXPORT_HEADERS.includes('معرّف النظام'))
})
