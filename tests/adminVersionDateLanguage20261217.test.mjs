// 17 Dec: measured on the English dashboard, the published-versions rows printed «9 ديسمبر 2026». The date was
// wrapped in at(), whose {date} placeholder never substitutes, so the Arabic month reached the English panel.
// The fix passes lang into the formatter. This test pins both ends: the text itself, and the absence of the wrap.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { versionPublishedAt, versionStamp } from '../src/admin/versionRowText.js'

const arabic = /[\u0600-\u06FF]/
const iso = '2026-12-09T10:30:00Z'

test('a published date follows the panel language', () => {
  const en = versionPublishedAt(iso, 'en')
  assert.ok(en.includes('December'), 'English panel got: ' + en)
  assert.ok(!arabic.test(en), 'Arabic letters in the English date: ' + en)
  const ar = versionPublishedAt(iso, 'ar')
  assert.ok(ar.includes('ديسمبر'), 'Arabic panel got: ' + ar)
  // The default stays Arabic: every existing caller that passes no lang keeps its current words.
  assert.equal(versionPublishedAt(iso), ar)
})

test('the version stamp follows the panel language too', () => {
  const en = versionStamp(iso, 'missing', 'en')
  assert.ok(en.includes('December') && !arabic.test(en), 'English stamp got: ' + en)
  assert.equal(versionStamp(null, 'nothing yet', 'en'), 'nothing yet')
})

test('no admin screen pushes a date through at(), which cannot fill {date}', () => {
  // at() translates a fixed string with named placeholders. A date handed to it as a variable renders the raw
  // template, which is how «9 ديسمبر 2026» survived in English. Callers must pass lang instead.
  const dir = 'src/admin'
  const offenders = []
  for (const name of fs.readdirSync(dir)) {
    if (!/\.jsx?$/.test(name)) continue
    const src = fs.readFileSync(dir + '/' + name, 'utf8')
    for (const m of src.matchAll(/\bat\(\s*version(PublishedAt|Stamp)\s*\(/g)) offenders.push(name + ': ' + m[0])
  }
  assert.deepEqual(offenders, [])
})
