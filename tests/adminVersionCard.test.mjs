import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const overview = () => fs.readFileSync('src/admin/AdminOverview.jsx', 'utf8')
const admin = () => fs.readFileSync('src/Admin.jsx', 'utf8')

test('the version card and its foot read installs from one userCounts load', () => {
  const counts = admin()
  assert.ok(counts.includes("where('native','==',true),where('appVersion','==',v)"))
  assert.ok(counts.includes("where('native','==',false),where('appVersion','==',v)"))
  assert.ok(!counts.includes("where('platform','==','desktop'),where('appVersion','==',v)"))
  assert.ok(counts.includes('nativeVersions:'))
  assert.ok(counts.includes('webVersions:'))
  const card = overview()
  assert.ok(card.includes('uc.nativeVersions'))
  assert.ok(card.includes('versionCompare.installs'))
  assert.ok(!card.includes('total={uc.native}'))
})

test('web sessions are a separate number, never part of the install count', () => {
  const card = overview()
  assert.ok(card.includes('جلسات الويب (native false) مش محسوبة هنا'))
  assert.ok(card.includes('webLatest'))
})

test('a reported version that no release published stays visible on the card', () => {
  const card = overview()
  assert.ok(card.includes('data-testid="unpublished-version"'))
  assert.ok(card.includes('مش إصدار منشور على GitHub'))
  assert.ok(card.includes('publishedTags.includes(String(r.v))'))
})

test('a missing published release or a missing count reads as unrecorded, never as zero', () => {
  const card = overview()
  assert.ok(card.includes("versionCompare.latestCount == null ? '—'"))
  assert.ok(card.includes('مش مسجل في العينة'))
  assert.ok(card.includes("'مش محمّل'"))
})
