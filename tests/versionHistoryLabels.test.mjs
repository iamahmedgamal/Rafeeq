import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { versionName, versionWhen } from '../src/utils/versionHistory.js'

const studio = fs.readFileSync(new URL('../src/admin/AdminCardsStudio.jsx', import.meta.url), 'utf8')

test('a stored ISO stamp becomes a readable Cairo date with Latin digits', () => {
  const out = versionWhen('2026-12-06T21:14:03.512Z')
  assert.match(out, /2026/)
  assert.match(out, /:/)
  assert.ok(!/[\u0660-\u0669]/.test(out), 'digits stay Latin so they read the same as the rest of the panel')
  assert.ok(!out.includes('T21:'), 'no raw ISO left')
  assert.equal(versionWhen('not a date'), 'تاريخ غير معروف')
})

test('a version is named, and the name is stable for the same id', () => {
  const id = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d'
  assert.equal(versionName({ id }), 'إصدار 3B4C5D')
  assert.equal(versionName({ id }), versionName({ id }))
  assert.equal(versionName({ id, label: 'نسخة العيد' }), 'نسخة العيد')
  assert.equal(versionName({}), 'إصدار بدون معرّف')
})

test('the history list no longer prints the raw stamp or the raw id as its label', () => {
  assert.ok(studio.includes('versionWhen(row.publishedAt,lang)'))
  assert.ok(studio.includes('versionName(row,lang)'))
  assert.ok(!/>\{row\.publishedAt\}</.test(studio), 'the raw stamp is printed as a label again, whatever its tag or class')
  assert.ok(/<details[\s\S]{0,200}\{row\.id\}<\/bdi>/.test(studio), 'the raw id moves into a folded line')
  assert.ok(!/معرّف النسخة: \$\{result\.version\}/.test(studio), 'the save message must not print the raw id')
})
test('version labels follow the dashboard language', () => {
  assert.equal(versionWhen('not a date', 'en'), 'Unknown date')
  assert.equal(versionName({ id: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d' }, 'en'), 'Version 3B4C5D')
  assert.equal(versionName({}, 'en'), 'Version with no ID')
  assert.doesNotMatch(versionWhen('2026-12-06T21:14:03.512Z', 'en'), /[\u0600-\u06FF]/)
})
