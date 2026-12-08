// One hedge per screen, and the line the eye lands on says only what changed and where the source is. The two
// sentences that qualify the claim, and the recording date, moved into the disclosure where a reader who wants them
// will look. The duplicate "source or review date unconfirmed" label is suppressed wherever that line is present.
import test from 'node:test'
import assert from 'node:assert/strict'
import {tagOf} from './helpers/jsxTag.mjs'
import { readFileSync } from 'node:fs'

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
const evidence = readFileSync(new URL('../src/components/ui/CatalogEvidence.jsx', import.meta.url), 'utf8')
const line = app.split('\n').find(l => l.includes('service-manual-source')) || ''

test('the line on screen says what changed and where the source is, and stops there', () => {
  assert.match(line, /فيه حقول اتعدّلت يدويًا ولسه ما اتأكدتش:/)
  assert.match(line, /مصدر الإدخال:/)
  assert.doesNotMatch(line, /تاريخ التسجيل/, 'the recording date belongs in the disclosure, not the line')
  assert.doesNotMatch(line, /مش مراجعة رسمية أو اعتماد للرسوم/, 'the qualifier belongs in the disclosure')
  assert.doesNotMatch(line, /المصدر القديم/, 'the old-source note belongs in the disclosure')
})

test('the qualifier and the date are still shown, one disclosure below', () => {
  assert.match(app, /data-testid="service-manual-edit-detail"/)
  assert.match(app, /التعديل اليدوي مسجّل بتاريخ/)
  assert.match(app, /ومش مراجعة رسمية أو اعتماد للرسوم/)
  assert.match(app, /والمصدر القديم يخص النسخة السابقة أو الحقول غير المعدّلة/)
})

test('the duplicate hedge is suppressed exactly where that line is shown', () => {
  const evidenceTag = tagOf(app, 'CatalogEvidence')
  assert.ok(evidenceTag, 'the evidence component is still rendered')
  for (const frag of ['record={cur}', 'lang={lang}', "suppressUnknown={cur.contentEdit?.verification==='unconfirmed'}"]) {
    assert.ok(evidenceTag.includes(frag), 'the evidence component lost ' + frag)
  }
  assert.ok(evidenceTag.trim().endsWith('/>'), 'the evidence component still closes itself')
  assert.match(evidence, /if \(suppressUnknown && state === 'unknown'\) return null/)
})
