import test from 'node:test'
import assert from 'node:assert/strict'
import { recordTime, summarizeClass, summarizeChanges, changeHeadline, EDIT_TIME_FIELDS } from '../src/admin/packChanges.js'

const PUBLISHED = '2026-12-10T12:10:15.781Z'

test('recordTime reads the first field that parses, including Firestore timestamps', () => {
  assert.equal(recordTime({ updatedAt: '2026-12-12T00:00:00Z' }).toISOString(), '2026-12-12T00:00:00.000Z')
  assert.equal(recordTime({ updated_at: 1765000000000 }).getTime(), 1765000000000)
  assert.equal(recordTime({ savedAt: { seconds: 1765000000 } }).getTime(), 1765000000000)
  assert.equal(recordTime({ savedAt: { toDate: () => new Date('2026-12-11T00:00:00Z') } }).toISOString(), '2026-12-11T00:00:00.000Z')
  assert.equal(recordTime({ name: 'x' }), null)
  assert.equal(recordTime(null), null)
  assert.ok(EDIT_TIME_FIELDS.includes('updatedAt'))
})

test('a row written after the publish is changed, before it is unchanged, no time is undated', () => {
  const s = summarizeClass({ label: 'services', publishedAt: PUBLISHED, rows: [
    { id: 'a', data: { name: 'جوازات', updatedAt: '2026-12-12T09:00:00Z' } },
    { id: 'b', data: { name: 'أحوال', updatedAt: '2026-12-09T09:00:00Z' } },
    { id: 'c', data: { name: 'تموين' } }
  ] })
  assert.equal(s.total, 3)
  assert.equal(s.changed.length, 1)
  assert.equal(s.changed[0].name, 'جوازات')
  assert.equal(s.unchanged, 1)
  assert.equal(s.undated, 1)
})

test('changed rows are newest first', () => {
  const s = summarizeClass({ label: 'services', publishedAt: PUBLISHED, rows: [
    { id: 'old', data: { name: 'أ', updatedAt: '2026-12-11T00:00:00Z' } },
    { id: 'new', data: { name: 'ب', updatedAt: '2026-12-13T00:00:00Z' } }
  ] })
  assert.deepEqual(s.changed.map(r => r.name), ['ب', 'أ'])
})

test('without a published timestamp every row is undated, never unchanged', () => {
  const s = summarizeClass({ label: 'services', publishedAt: null, rows: [{ id: 'a', data: { updatedAt: '2026-12-12T00:00:00Z' } }] })
  assert.equal(s.undated, 1)
  assert.equal(s.unchanged, 0)
  assert.equal(s.changed.length, 0)
})

test('summarizeChanges adds the classes and keeps the publish time', () => {
  const out = summarizeChanges({ publishedAt: PUBLISHED, classes: [
    { label: 'services', rows: [{ id: 'a', data: { updatedAt: '2026-12-12T00:00:00Z' } }, { id: 'b', data: {} }] },
    { label: 'appContent', rows: [{ id: 'doc', data: { at: '2026-12-09T00:00:00Z' } }] }
  ] })
  assert.equal(out.total, 3)
  assert.equal(out.changed, 1)
  assert.equal(out.undated, 1)
  assert.equal(out.publishedAt, PUBLISHED)
})

test('the headline names the unknown rows instead of hiding them', () => {
  const out = summarizeChanges({ publishedAt: PUBLISHED, classes: [{ label: 'services', rows: [{ id: 'a', data: { updatedAt: '2026-12-12T00:00:00Z' } }, { id: 'b', data: {} }] }] })
  const line = changeHeadline(out)
  assert.match(line, /1 سجل اتغيّر/)
  assert.match(line, /من غير وقت تعديل/)
  assert.equal(changeHeadline(null), '')
  assert.match(changeHeadline({ publishedAt: null, total: 0, changed: 0, undated: 0 }), /مفيش وقت نشر/)
})
