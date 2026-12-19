import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { BUILTIN } from '../src/data/services.js'
import { EN_TRANSIT_SERVICES_CHROME } from '../src/utils/transitServicesI18n.js'
import {
  PAPER_ISSUERS, PAPER_AUTHORITIES, PAPER_LOOKED, classifyPaper, paperIssuerId, paperIssuer, paperOf, paperFacts,
  paperAuthority, paperLooked, paperFeeRows, PAPER_WHERE_UNKNOWN, PAPER_HOW_UNKNOWN, PAPER_FEE_UNKNOWN,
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
  // The fold and the estimate read the same rule table the page reads, never a second copy typed in the screen.
  assert.match(app, /const findDep=\(t,cur\)=>\{const id=paperIssuerId\(t,cur\)/)
  assert.ok(PAPER_ISSUERS.length >= 13, 'the issuing rules are still all there')
})

test('a paper the catalogue has no page for still names its authority, when one was read', () => {
  // The name-confusion certificate has no service page here; its authority does, and the row was read on the page
  // it cites (investinegypt.gov.eg, 8 Feb 2026 launch note).
  const authority = paperAuthority('1- شهادة عدم التباس الاسم معتمدة من السجل التجاري.')
  assert.ok(authority, 'the name-confusion certificate resolves')
  assert.match(authority.name, /استثمار/)
  assert.match(authority.url, /^https:\/\//)
  assert.equal(authority.readAt, '2026-12-19')

  const facts = paperFacts(null, authority)
  assert.equal(facts.gapWhere, false, 'where comes from the authority row')
  assert.equal(facts.where, authority.where)
  assert.equal(facts.gapHow, false, 'how comes from the authority row')
  assert.equal(facts.gapFee, true, 'the page still says the fee is not published')
})

test('every authority row cites a page and a read date, and matches on its own wording', () => {
  assert.ok(PAPER_AUTHORITIES.length > 0)
  for (const row of PAPER_AUTHORITIES) {
    // http is accepted for the governorate portals that publish over it and nothing else; the Alexandria traffic
    // pages the licence rows cite are http-only, and refusing them would push a row to a worse page.
    assert.match(row.url, /^https?:\/\//, `no page cited for ${row.name}`)
    assert.match(row.readAt, /^\d{4}-\d{2}-\d{2}$/, `no read date for ${row.name}`)
    assert.ok(row.match.length > 0, `no wording to match for ${row.name}`)
    assert.ok(row.name && row.where, `no authority name/place for ${row.name}`)
  }
  assert.equal(paperAuthority('3 صور ملونة 4×6 خلفية بيضاء حديثة'), null)
  assert.equal(paperAuthority(''), null)
})

test('a paper someone looked for and did not find keeps the date and the reason', () => {
  // The traffic/utilities sector batch (19 Dec) recorded four papers it could not find published. The page must
  // say a search happened, not that nobody has looked.
  const looked = paperLooked('لوحات معدنية بدل فاقد أو تالف')
  assert.ok(looked, 'the metal plates row is a searched paper')
  assert.equal(looked.checkedAt, '2026-12-19')
  assert.ok(looked.reason.length > 10, 'the reason is recorded')
  for (const row of PAPER_LOOKED) {
    assert.match(row.checkedAt, /^\d{4}-\d{2}-\d{2}$/, `no check date for ${row.reason}`)
    assert.ok(row.reason.trim().length > 0, 'every searched paper says why it is not published')
  }
  assert.equal(paperLooked('3 صور ملونة 4×6 خلفية بيضاء حديثة'), null)
})

test('a copy of a document is not the document, and the original is still named', () => {
  // A ration-card photocopy used to open the national ID page: the copy rule now answers first, and keeps the
  // original's service so the page can say where the original comes from.
  const copy = classifyPaper('صورة بطاقة التموين المميكنة مسجل عليها اسم مكتب التموين، إن وجدت.')
  assert.equal(copy.kind, 'copy')
  assert.equal(copy.serviceId, 'ration-card')
  const issued = classifyPaper('أصل بطاقة الرقم القومي أو أصل جواز السفر بالنسبة للأجانب')
  assert.equal(issued.kind, 'issued')
  assert.equal(issued.serviceId, 'id-card')
})

test('a published fee keeps its channel, and an unpublished one stays unpublished', () => {
  // The lost-ID replacement is published for the online portal only. The paper page shows that one row and not a
  // counter price nobody publishes.
  const lost = paperFeeRows('id-lost')
  assert.equal(lost.length, 1)
  assert.match(lost[0].price, /175/)
  assert.match(lost[0].label, /أونلاين/)
  // The criminal record prints the fee and the martyr stamp as two separate lines: adding them would publish a
  // figure no page publishes.
  const record = paperFeeRows('criminal-record')
  assert.ok(record.some((row) => /42/.test(row.price)))
  assert.ok(record.some((row) => /طابع/.test(row.label) && /5/.test(row.price)))
  // A service the authority prices nowhere keeps no rows, and the page says so instead of a number.
  assert.deepEqual(paperFeeRows('driving'), [])
  assert.equal(paperFeeRows('no-such-service'), null)
  const facts = paperFacts({ id: 'driving', office: 'المرور', online: '', steps: [], fees: [{ label: 'x', price: '9' }] })
  assert.equal(facts.gapFee, true)
  assert.deepEqual(facts.fees, [])
})
