// The publishing door has to be honest about what a publish reaches. The sentence about the published build used to
// be a fixed claim that would go stale the moment a build carrying the pack reader shipped, and a read that came back
// with no classes used to look like a green light.
//
// 2026-12-09 text correction: the line used to print the stored settings value (`latestBuild`) and call it the
// recorded build. That value only moves when the settings form is saved, so the screen said 385 while the release
// route served build 398 — a number on a screen that explains the pack channel, and wrong. The wording moved into
// packReaderLine(), which prints the build the release route serves and names the stored value when it lags. The two
// source assertions below were rewritten to match the new sentence; this is a text correction, not a loosened guard.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { packReaderLine } from '../src/admin/packPublishText.js'

const panel = fs.readFileSync(new URL('../src/admin/AdminPacks.jsx', import.meta.url), 'utf8')
const shell = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')
const copy = fs.readFileSync(new URL('../src/admin/packPublishText.js', import.meta.url), 'utf8')

test('the screen reads the published build instead of assuming it', () => {
  assert.match(panel, /export default function AdminPacks\(\{ publishedBuild = null, lang = 'ar' \}\)/)
  assert.match(shell, /<AdminPacks publishedBuild=\{latestBuild\} lang=\{lang\}\/>/)
  assert.ok(panel.includes('readPublishedRelease'), 'the release route is the source of the published build')
})

test('the line states the mechanism and hands the number to packReaderLine', () => {
  assert.ok(copy.includes('اللي بيستقبلها هو الجهاز اللي عليه بناء فيه قارئ الباكدجات'))
  assert.match(panel, /packReaderLine\(\{ releaseState, releaseBuild: release\?\.build \|\| 0, storedBuild: storedBuildNumber, lang \}\)/)
  assert.ok(!panel.includes('مفيهوش قارئ الباكدجات'), 'no claim about which build carries the reader')
  assert.ok(!panel.includes('PACK_CLIENT_AFTER_BUILD'), 'no threshold that would go stale')
})

test('the line prints the published build and names the stored value when it lags', () => {
  const text = packReaderLine({ releaseState: 'ready', releaseBuild: 398, storedBuild: 385 })
  assert.ok(text.includes('آخر بناء منشور 398'), 'the published build is the number printed')
  assert.ok(text.includes('المخزّن في الإعدادات 385 متأخر عنه'), 'the lagging stored value is named, not hidden')
  assert.ok(text.includes('راجعه في شاشة الإصدارات'), 'the person is sent to the screen that owns the number')
})

test('a stored value that matches the release is not called late', () => {
  const text = packReaderLine({ releaseState: 'ready', releaseBuild: 398, storedBuild: 398 })
  assert.ok(text.includes('آخر بناء منشور 398'))
  assert.ok(!text.includes('متأخر'), 'nothing lags, so nothing is called late')
})

test('an unread release is named unread and prints no build number at all', () => {
  const text = packReaderLine({ releaseState: 'error', releaseBuild: 0, storedBuild: 385 })
  assert.ok(text.includes('رقم البناء المنشور ما اتقرأش من مسار الإصدار'))
  assert.ok(!text.includes('385'), 'the stored value is not printed as if it were the published build')
  assert.ok(!/آخر بناء منشور \d/.test(text), 'no number stands in for a read that did not happen')
})

test('while the release is still being read the line says it has not been read yet', () => {
  const text = packReaderLine({ releaseState: 'loading', releaseBuild: 0, storedBuild: 385 })
  assert.ok(text.includes('لسه ما اتقرأش'))
  assert.ok(!text.includes('385'))
})

test('a read with no classes blocks the publish instead of looking empty and green', () => {
  assert.match(panel, /const collectionsMissing = previewState === 'ready' && !collections\.length/)
  assert.match(panel, /const blocked = previewState !== 'ready' \|\| !preview\?\.gate\?\.ok \|\| collectionsMissing/)
  assert.ok(panel.includes('الخادم رجّع قراءة من غير أي قسم'))
})
