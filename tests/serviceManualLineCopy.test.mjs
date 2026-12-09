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
  // 09/12/2026: the source of a manual edit is no longer printed under the field on the screen. It lives on the
  // sources page (account > sources), which shows the same URL, the same note and the recording date.
  assert.doesNotMatch(line, /مصدر الإدخال:/, 'the source of the manual edit came back to the service screen')
  assert.doesNotMatch(line, /<a /, 'a link came back to the manual-edit line')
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

test('the sources fold states each page once with its read date, and the duplicate review line is gone', () => {
  // 09/12/2026: the fold used to print «آخر مراجعة» and then «مراجعة مسجّلة · التاريخ · المصدر» right under it, so the
  // same date and the word «المصدر» appeared twice. One list now answers both questions: which page, and when it was read.
  assert.ok(!/CatalogEvidence/.test(app), 'the review badge is back in the sources fold, duplicating the list date')
  // 9 Dec 2026, Ahmed: no «المصدر» line under any item on any screen — every source lives in one place,
  // حسابي ← كل المصادر. The service card keeps its notes fold, but the source rows moved out of it.
  assert.ok(!app.includes('service-source-list'), 'the inline sources list came back to the service card')
  assert.match(app, /data-testid="service-source-stale"/, 'the stale-review warning was lost with the badge')
  assert.match(app, /data-testid="service-source-stale"/, 'the stale-review warning was lost with the badge')
  assert.match(app, /catalogEvidence\(cur\)/, 'the fold no longer asks the helper whether the review is stale')
  assert.match(app, /==='stale'/, 'the fold no longer branches on the stale state')
  assert.match(evidence, /if \(suppressUnknown && state === 'unknown'\) return null/)
})
