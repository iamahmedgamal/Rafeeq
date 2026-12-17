import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { versionPublishedAt, versionIdText } from '../src/admin/versionRowText.js'

test('a published version shows a readable Cairo timestamp, or says it has none', () => {
  assert.equal(versionPublishedAt('2026-12-07T12:30:00.000Z'), '7 ديسمبر 2026، 2:30 م')
  assert.equal(versionPublishedAt({ toDate: () => new Date('2026-12-07T12:30:00.000Z') }), '7 ديسمبر 2026، 2:30 م')
  assert.equal(versionPublishedAt(null), 'تاريخ النشر مش مسجّل')
  assert.equal(versionPublishedAt(''), 'تاريخ النشر مش مسجّل')
  assert.equal(versionPublishedAt('nope'), 'تاريخ النشر مش مسجّل')
})

test('the version id is labelled, never printed bare', () => {
  assert.equal(versionIdText('v-123'), 'v-123')
  assert.equal(versionIdText(''), 'معرّف النسخة مش مسجّل')
})

test('the versions list uses both helpers and prints neither raw value', () => {
  const src = readFileSync(new URL('../src/admin/AdminLiveSettings.jsx', import.meta.url), 'utf8')
  assert.match(src, /versionPublishedAt\(row\.publishedAt, lang\)/)
  assert.match(src, /versionIdText\(row\.id\)/)
  assert.ok(!/\{row\.publishedAt\}/.test(src))
  assert.ok(!/<bdi className="block break-all text-xs">\{row\.id\}/.test(src))
})
