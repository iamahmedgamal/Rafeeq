import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { EN_TRANSIT_SERVICES_CHROME } from '../src/utils/transitServicesI18n.js'
import {
  PAPER_ISSUERS, paperIssuerId, paperIssuer, paperOf, paperFacts,
  PAPER_WHERE_UNKNOWN, PAPER_HOW_UNKNOWN, PAPER_FEE_UNKNOWN,
} from '../src/utils/paperGuide.js'

// One paper, three answers (19 Dec 2026): the checklist row opens a page that says where the paper comes from, how
// it is issued and what it costs. Everything on that page is read from the issuing service's own record, and the
// page says which answer is not published instead of guessing. These tests hold both halves of that promise.
const byId = id => BUILTIN.find(s => s.id === id) || null

test('a paper names the service that issues it', () => {
  assert.equal(paperIssuerId('شهادة الميلاد (الرقم القومي المميكنة)'), 'birth-cert')
  assert.equal(paperIssuerId('بطاقة رقم قومي سارية وبياناتها محدّثة'), 'id-card')
  assert.equal(paperIssuerId('صحيفة الحالة الجنائية (فيش) حديثة'), 'criminal-record')
})

test('a service never issues the paper it asks for', () => {
  // The id card asks for a birth certificate and the birth-certificate service asks for an id card: each must point
  // at the other one, never back at itself.
  assert.equal(paperIssuerId('شهادة الميلاد المختومة', 'birth-cert'), null)
  assert.equal(paperIssuerId('شهادة الميلاد المختومة', 'id-card'), 'birth-cert')
})

test('a paper the catalogue has no issuing record for resolves to nothing', () => {
  assert.equal(paperIssuerId('3 صور ملونة 4×6 خلفية بيضاء حديثة'), null)
  assert.equal(paperIssuerId(''), null)
  assert.equal(paperIssuerId(null), null)
})

test('the issuing record is read out of the catalogue, not written here', () => {
  const issuer = paperIssuer('شهادة الميلاد المميكنة', 'passport', byId)
  assert.equal(issuer.id, 'birth-cert')
  assert.equal(paperIssuer('3 صور ملونة 4×6', 'passport', byId), null)
})

test('the page answers all three questions from the issuing record', () => {
  const issuer = byId('birth-cert')
  const facts = paperFacts(issuer)
  assert.ok(facts.where, 'the issuing office is on the page')
  assert.equal(facts.where, issuer.office)
  assert.ok(facts.online || facts.steps.length, 'how it is issued is on the page')
  assert.ok(facts.fees.length > 0, 'the fee rows are on the page')
  assert.equal(facts.gapWhere, false)
  assert.equal(facts.gapHow, false)
  assert.equal(facts.gapFee, false)
})

test('each question is admitted separately when the record does not answer it', () => {
  const facts = paperFacts(null)
  assert.deepEqual(facts.steps, [])
  assert.deepEqual(facts.fees, [])
  assert.equal(facts.gapWhere, true)
  assert.equal(facts.gapHow, true)
  assert.equal(facts.gapFee, true)
  // A record with an office and no published fee keeps its office: one gap never blanks the other two answers.
  const half = paperFacts({ office: 'السجل المدني', online: '', steps: [], fees: [] })
  assert.equal(half.where, 'السجل المدني')
  assert.equal(half.gapWhere, false)
  assert.equal(half.gapFee, true)
})

test('a paper keeps its own wording, condition and the case it is conditional on', () => {
  const plain = paperOf('شهادة الميلاد')
  assert.deepEqual(plain, { text: 'شهادة الميلاد', if: '', condition: '' })
  const conditional = paperOf({ text: 'مستند الحالة الاجتماعية', if: 'للإناث', condition: 'إن لم تُذكر بالبطاقة' })
  assert.equal(conditional.text, 'مستند الحالة الاجتماعية')
  assert.equal(conditional.if, 'للإناث')
  assert.equal(conditional.condition, 'إن لم تُذكر بالبطاقة')
})

test('the three gap sentences are distinct and say nothing they cannot support', () => {
  const sentences = [PAPER_WHERE_UNKNOWN, PAPER_HOW_UNKNOWN, PAPER_FEE_UNKNOWN]
  assert.equal(new Set(sentences).size, 3)
  for (const line of sentences) assert.match(line, /منشور/, 'every gap says what is not published')
})

test('every paper string on the page has an English entry', () => {
  const strings = [
    'إزاي أطلع الورقة؟', 'علّم على الورقة', 'تطلعها منين', 'إزاي تطلعها', 'بكام', 'مطلوبة في: ',
    'افتح خدمة {name} كاملة', 'افتح صفحة الخدمة اللي بتطلبها',
    PAPER_WHERE_UNKNOWN, PAPER_HOW_UNKNOWN, PAPER_FEE_UNKNOWN,
  ]
  const missing = strings.filter(s => !EN_TRANSIT_SERVICES_CHROME[s])
  assert.deepEqual(missing, [])
})

test('the checklist row opens the paper page, and the table has one home', () => {
  const app = fs.readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8')
  // Both the checklist and the conditional-papers fold carry the opener, so a paper is one tap away in either list.
  assert.equal((app.match(/data-testid="paper-open"/g) || []).length, 2)
  assert.match(app, /const openPaper=/)
  // The issuing table is imported from the one module that defines it, never re-typed in the screen.
  assert.match(app, /const DOC_DEPS=PAPER_ISSUERS/)
  assert.equal(PAPER_ISSUERS.length, 13)
})
