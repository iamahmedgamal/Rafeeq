import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { correctionDraftProblem } from '../src/utils/busCatalog.js'

const panel = readFileSync(new URL('../src/admin/AdminBundledBusCorrection.jsx', import.meta.url), 'utf8')
const screen = readFileSync(new URL('../src/admin/AdminTransitRecords.jsx', import.meta.url), 'utf8')

test('the panel asks for the evidence a correction has to bring, and invents none', () => {
  const empty = correctionDraftProblem({ route: 'مسار', sourceDocumentDate: '', sourceUrl: '' })
  assert.match(empty.sourceDocumentDate, /تاريخ المستند/)
  assert.match(empty.sourceUrl, /رابط المصدر/)
  assert.equal(empty.route, undefined)
  assert.match(correctionDraftProblem({ route: 'مسار', sourceDocumentDate: '2026-12-01', sourceUrl: 'http://x.example/a' }).sourceUrl, /https/)
  assert.match(correctionDraftProblem({ route: '', sourceDocumentDate: '2026-12-01', sourceUrl: 'https://x.example/a' }).route, /المسار/)
  assert.deepEqual(correctionDraftProblem({ route: 'مسار', sourceDocumentDate: '2026-12-01', sourceUrl: 'https://x.example/a' }), {})
})

test('the save says what it did, not that the change arrived', () => {
  assert.ok(panel.includes('اتحفظ. هيظهر للمستخدمين خلال دقايق.'), 'the save message does not say what actually happens')
  assert.ok(panel.includes('ظهر للمستخدمين'), 'the panel never reports the manifest it watched')
  assert.ok(panel.includes('pack_manifest'), 'the panel does not read the manifest after saving')
  assert.ok(!panel.includes('تم الحفظ'), 'the save message claims completion')
  assert.ok(panel.includes('data-testid="correction-arrival"'), 'the panel does not print where the row will land')
})

test('a hidden row has no correction button, and a duplicated number is shown, not guessed', () => {
  assert.ok(panel.includes('صف مخفي، مالوش مصدر'), 'a hidden row offers a correction')
  assert.ok(panel.includes('الرقم ده مطبوع في'), 'a duplicated number is not named')
  assert.ok(panel.includes('dupes.map'), 'the duplicated rows are not both shown')
  assert.ok(panel.includes('disabled={blocked'), 'the review button is not blocked by a missing field')
})

test('the panel is mounted on the transit records screen', () => {
  assert.ok(screen.includes('<AdminBundledBusCorrection'), 'the panel is not mounted')
  assert.ok(screen.includes("collectionName==='transitData'&&canEdit&&<AdminBundledBusCorrection"), 'the panel shows for the wrong collection or without edit rights')
})
