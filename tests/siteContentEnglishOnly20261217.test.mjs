// Found 17 Dec 2026 (Muse's web round): the site printed Arabic to an English reader when the operator pasted Arabic
// into an English box. featureCopy was doing what it was told — it prefers the En field and falls back to the app's
// own English copy — so the fix belongs at the write boundary, not in the reader.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { normalizeSiteContent, validateSiteContentPublication, arabicInEnglishField } from '../src/utils/siteContent.js'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const row = over => ({ title: 'عنوان', body: 'وصف', titleEn: 'Title', bodyEn: 'Body', reviewedAt: '2026-12-17', reviewedBy: 'staff@rafeeq.app', ...over })
const publication = over => ({ schemaVersion: 1, features: { services: row(over) }, trainNotes: {} })

test('the detector names the English field that holds Arabic, and stays quiet on real English', () => {
  assert.equal(arabicInEnglishField({ titleEn: 'Get your paperwork done', bodyEn: 'Papers, steps, fees.' }), '')
  assert.equal(arabicInEnglishField({ titleEn: 'خلّص ورقك', bodyEn: 'Papers' }), 'titleEn')
  assert.equal(arabicInEnglishField({ titleEn: 'Papers', bodyEn: 'خلّص ورقك' }), 'bodyEn')
})

test('a publication carrying Arabic in an English field is refused, and the Arabic-only row still publishes', () => {
  assert.equal(validateSiteContentPublication(publication({ titleEn: 'خلّص ورقك' })), null)
  assert.equal(validateSiteContentPublication(publication({ bodyEn: 'وصف بالعربي' })), null)
  assert.ok(validateSiteContentPublication(publication({})), 'clean English still publishes')
})

test('the normaliser drops Arabic from an English field instead of storing it', () => {
  const stored = normalizeSiteContent({ features: { services: { title: 'خلّص ورقك', titleEn: 'خلّص ورقك', body: 'وصف', bodyEn: 'Steps' } } })
  assert.equal(stored.features.services.titleEn, '')
  assert.equal(stored.features.services.bodyEn, 'Steps')
  assert.equal(stored.features.services.title, 'خلّص ورقك', 'the Arabic field keeps its own text')
})

test('the dashboard refuses the save with a message that names the fields, not with a silent drop', () => {
  const screen = read('src/admin/AdminSiteContent.jsx')
  assert.ok(screen.includes('arabicInEnglishField'), 'the screen runs the same detector')
  assert.ok(screen.includes('الحقول الإنجليزية لازم تكون بالإنجليزي'), 'the operator is told what is wrong')
  assert.ok(screen.includes('setMessage'), 'the refusal is visible')
})
