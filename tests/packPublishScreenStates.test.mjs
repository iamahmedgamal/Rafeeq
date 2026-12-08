// The publishing door has to be honest about what a publish reaches. The sentence about the published build used to
// be a fixed claim that would go stale the moment a build carrying the pack reader shipped, and a read that came back
// with no classes used to look like a green light.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const panel = fs.readFileSync(new URL('../src/admin/AdminPacks.jsx', import.meta.url), 'utf8')
const shell = fs.readFileSync(new URL('../src/Admin.jsx', import.meta.url), 'utf8')

test('the screen reads the published build instead of assuming it', () => {
  assert.match(panel, /export default function AdminPacks\(\{ publishedBuild = null \}\)/)
  assert.match(shell, /<AdminPacks publishedBuild=\{latestBuild\}\/>/)
})

test('the line states the mechanism and the recorded build number instead of claiming which builds read packs', () => {
  assert.ok(panel.includes('اللي بيستقبلها هو الجهاز اللي عليه بناء فيه قارئ الباكدجات'))
  assert.ok(panel.includes('رقم البناء المسجّل دلوقتي ${publishedBuildNumber}'), 'the number it is talking about is printed')
  assert.ok(panel.includes('راجعه في شاشة الإصدارات'), 'the person is sent to the screen that owns the number')
  assert.ok(!panel.includes('مفيهوش قارئ الباكدجات'), 'no claim about which build carries the reader')
  assert.ok(!panel.includes('PACK_CLIENT_AFTER_BUILD'), 'no threshold that would go stale')
})

test('an unread build number is named as unknown, not guessed', () => {
  assert.ok(panel.includes('رقم البناء المسجّل مش مقروء'))
})

test('a read with no classes blocks the publish instead of looking empty and green', () => {
  assert.match(panel, /const collectionsMissing = previewState === 'ready' && !collections\.length/)
  assert.match(panel, /const blocked = previewState !== 'ready' \|\| !preview\?\.gate\?\.ok \|\| collectionsMissing/)
  assert.ok(panel.includes('الخادم رجّع قراءة من غير أي قسم'))
})
