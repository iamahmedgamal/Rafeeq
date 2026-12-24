import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { normalizeSiteContent, featureCopy, SITE_LIMITS } from '../src/utils/siteContent.js'

test('missing or invalid content falls back to defaults', () => {
  assert.deepEqual(normalizeSiteContent(null), { features: {}, trainNotes: {} })
  assert.deepEqual(normalizeSiteContent('x'), { features: {}, trainNotes: {} })
  const base = { title: 'أصلي', body: 'وصف أصلي' }
  assert.deepEqual(featureCopy(normalizeSiteContent({}), 'services', 'ar', base), base)
})

test('feature copy is plain text, capped, and per-language', () => {
  const v = normalizeSiteContent({ features: {
    services: { title: '<b>جديد</b>', body: 'x'.repeat(SITE_LIMITS.body + 1), titleEn: 'New' },
    unknown: { title: 'no' }
  } })
  assert.equal(v.features.services.title, 'جديد')
  assert.equal(v.features.services.body, '')
  assert.equal(v.features.unknown, undefined)
  const base = { title: 'a', body: 'b' }
  assert.deepEqual(featureCopy(v, 'services', 'ar', base), { title: 'جديد', body: 'b' })
  assert.deepEqual(featureCopy(v, 'services', 'en', base), { title: 'New', body: 'b' })
})

test('train notes need a valid number, a note, a review date and an https source', () => {
  const v = normalizeSiteContent({ trainNotes: {
    '965': { note: 'محتاج تأكيد', reviewedAt: '2026-11-21', source: 'https://obs.enr.gov.eg/' },
    '2026': { note: 'x', reviewedAt: '2026-11-21', source: 'http://insecure.example' },
    '1': { note: 'no date' },
    'bad no!': { note: 'x', reviewedAt: '2026-11-21' },
    '7': { note: 'y', reviewedAt: '2026-13-45' }
  } })
  assert.deepEqual(Object.keys(v.trainNotes).sort(), ['2026', '965'])
  assert.equal(v.trainNotes['965'].source, 'https://obs.enr.gov.eg/')
  assert.equal(v.trainNotes['2026'].source, '')
})

test('no more than the cap of train notes is read', () => {
  const trainNotes = Object.fromEntries(Array.from({ length: 100 }, (_, i) => [String(i + 1), { note: 'n', reviewedAt: '2026-11-21' }]))
  assert.equal(Object.keys(normalizeSiteContent({ trainNotes }).trainNotes).length, SITE_LIMITS.trains)
})

test('siteContent and appContent retain public read while direct writes are server-protected', () => {
  const rules = fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  // 20 Dec 2026: navigation joined this list, so a test that pinned the whole literal list as one string went red
  // while the thing it asks about still held. The question is membership: the public documents may not be written
  // directly by a client.
  // 24 Dec 2026: the rule is an allowlist now, so "not writable by a client" means absent from it.
  const writeLine = (rules.match(/allow write: if id in \[([^\]]*)\] && can\('settings'\)/) || [])[1] || ''
  const allowed = writeLine.split(',').map(id => id.trim().replace(/^'|'$/g, '')).filter(Boolean)
  assert.ok(allowed.length, 'the allowlist is there')
  for (const id of ['appContent', 'siteContent', 'brandReference', 'prayerCard', 'navigation']) assert.ok(!allowed.includes(id), id + ' must not be writable by a client')
  const admin = fs.readFileSync(new URL('../src/admin/AdminSiteContent.jsx', import.meta.url), 'utf8')
  assert.doesNotMatch(admin, /apiKey|password|token|secret/i)
  assert.doesNotMatch(admin, /setDoc|await audit\(/)
  assert.match(admin, /siteContentApi/)
  assert.match(admin, /مراجعة المحتوى قبل النشر/)
})
