import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  APP_SUGGESTION_TYPE_KEYS, SUGGESTION_TYPES, suggestionDocId, suggestionProblem, reviewProblem, suggestionPoints, barcodeReportCountLabel, shortHash
} from '../src/utils/suggestions.js'
import { memberPointsLedgerId } from '../server/_pointsLedger.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'

// A suggestion's id is what stops one person's double tap from becoming two rows for a reviewer: fixed by the sender,
// the subject and the words, on one UTC day.
test('one suggestion, one id — the words can change, the subject cannot', () => {
  const base = { uid: 'u1', type: 'product', target: { kind: 'product', id: 'p-9' }, payload: { gtin: '6223000758565', name: 'جبنة رومي' }, text: 'منتج ناقص من الدليل', now: Date.UTC(2026, 11, 15, 9) }
  const id = suggestionDocId(base)
  assert.equal(id, suggestionDocId({ ...base, now: Date.UTC(2026, 11, 15, 21) }))
  // A retry with different words, or a second person's attempt after the text box was edited, is the same request.
  assert.equal(id, suggestionDocId({ ...base, text: 'منتج تاني خالص', now: Date.UTC(2026, 11, 15, 18) }))
  assert.equal(id, suggestionDocId({ ...base, payload: { gtin: '6223000758565' } }))
  assert.notEqual(id, suggestionDocId({ ...base, now: Date.UTC(2026, 11, 16, 9) }))
  // A different row about the same barcode is still the same subject: the barcode is what identifies the product.
  assert.equal(id, suggestionDocId({ ...base, target: { kind: 'product', id: 'p-10' } }))
  assert.notEqual(id, suggestionDocId({ ...base, payload: { gtin: '6223000758566' } }))
  assert.match(id, /^[A-Za-z0-9_-]+$/)
  assert.ok(id.length <= 128)
  // A general idea has no subject but its words, so two different ideas in a day are two rows.
  const idea = { uid: 'u1', type: 'general', target: { kind: 'app', id: '' }, now: Date.UTC(2026, 11, 15, 9) }
  assert.notEqual(suggestionDocId({ ...idea, text: 'تنبيه ميزانية' }), suggestionDocId({ ...idea, text: 'وضع ليلي' }))
  assert.equal(shortHash('abc'), shortHash('abc'))
  assert.notEqual(shortHash('abc'), shortHash('abd'))
})

test('what the app may send is bounded, and the four kinds are the only kinds', () => {
  // The four kinds a person picks in the app. «ناقص في الداتا» is filed by the server, so it has a label but is never
  // in this set - and a client that sends it by hand is refused.
  assert.deepEqual([...APP_SUGGESTION_TYPE_KEYS], ['product', 'edit', 'error', 'general'])
  assert.ok(SUGGESTION_TYPES.missing, 'the missing kind has no label')
  assert.equal(suggestionProblem({ type: 'missing', text: 'سطر واضح عن الحاجة الناقصة', target: { kind: 'route', id: 'r1' } }), 'اختار نوع الاقتراح الأول')
  const ok = { type: 'general', text: 'اقتراح كويس جدا', target: { kind: 'app' } }
  assert.equal(suggestionProblem(ok), '')
  assert.match(suggestionProblem({ ...ok, type: 'other' }), /نوع الاقتراح/)
  assert.match(suggestionProblem({ ...ok, text: 'قصير' }), /سطر واضح/)
  assert.match(suggestionProblem({ ...ok, text: 'ا'.repeat(1001) }), /أطول/)
  assert.match(suggestionProblem({ ...ok, target: { kind: 'nope' } }), /عن إيه/)
  assert.match(suggestionProblem({ ...ok, type: 'edit', target: { kind: 'route', id: '' } }), /الحاجة اللي عايز تعدّلها/)
  assert.equal(suggestionProblem({ ...ok, type: 'edit', target: { kind: 'route', id: 'r1' } }), '')
  assert.match(suggestionProblem({ ...ok, payload: { name: 'x'.repeat(121) } }), /طويلة/)
})

test('accepting needs a source, rejecting needs a reason from the closed set', () => {
  assert.equal(reviewProblem({ decision: 'accepted', source: 'https://example.com/doc' }), '')
  assert.match(reviewProblem({ decision: 'accepted', source: 'قصير' }), /مصدر القبول/)
  assert.equal(reviewProblem({ decision: 'rejected', reasonCode: 'no_source' }), '')
  assert.match(reviewProblem({ decision: 'rejected', reasonCode: 'whatever' }), /سبب الرفض/)
  assert.match(reviewProblem({ decision: 'rejected', reasonCode: 'other' }), /اكتب سبب الرفض/)
  assert.match(reviewProblem({ decision: 'maybe' }), /قبول أو رفض/)
})

test('the award comes from settings, and a value that is not a policy is refused rather than guessed', () => {
  assert.deepEqual(suggestionPoints({}), { ok: true, points: 20 })
  assert.deepEqual(suggestionPoints({ communityPointsRules: { suggestionApprove: 0 } }), { ok: true, points: 0 })
  assert.equal(suggestionPoints({ communityPointsRules: { suggestionApprove: 15 } }).points, 15)
  assert.equal(suggestionPoints({ communityPointsRules: { suggestionApprove: 500 } }).ok, false)
  assert.equal(suggestionPoints({ communityPointsRules: { suggestionApprove: 'ten' } }).ok, false)
})

test('the ledger row id is fixed by the event, so a retried award cannot be written twice', () => {
  const a = memberPointsLedgerId({ uid: 'u1', category: 'suggestion', refId: 's1' })
  const b = memberPointsLedgerId({ uid: 'u1', category: 'suggestion', refId: 's1' })
  assert.equal(a, b)
  assert.equal(a, 'u1_suggestion_s1')
  assert.notEqual(a, memberPointsLedgerId({ uid: 'u1', category: 'suggestion', refId: 's2' }))
})

test('a count of one reads as a statement, not a tally', () => {
  assert.equal(barcodeReportCountLabel(0), '')
  assert.equal(barcodeReportCountLabel(1), 'بلاغ واحد')
  assert.equal(barcodeReportCountLabel(2), 'بلاغين')
  assert.equal(barcodeReportCountLabel(7), '7 بلاغات')
})

test('the rules let a signed-in person create a pending row and let nobody write a decision', () => {
  const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8')
  const block = rules.slice(rules.indexOf('match /suggestions/{id}'), rules.indexOf('match /events/{id}'))
  assert.match(block, /hasOnly\(\['type','target','payload','text','uid','name','appVersion','platform','lang','status','createdAt'\]\)/)
  assert.match(block, /request\.resource\.data\.uid == request\.auth\.uid/)
  assert.match(block, /request\.resource\.data\.status == 'pending'/)
  assert.match(block, /request\.resource\.data\.createdAt == request\.time/)
  assert.match(block, /request\.resource\.data\.type in \['product','edit','error','general'\]/)
  assert.match(block, /allow update, delete: if false/)
  assert.doesNotMatch(block, /allow write/)
})

// ---------- the server side ----------
const fakeDoc = obj => ({ updateTime: '2026-12-15T18:00:00.000000Z', fields: toFsDoc(obj) })

function stubFetch({ suggestion, settings = {}, missingSuggestion = false, barcode = null }) {
  const calls = { commits: [] }
  const previous = globalThis.fetch
  globalThis.fetch = async (url, init = {}) => {
    if (String(url).endsWith(':commit')) {
      calls.commits.push(JSON.parse(init.body || '{}'))
      return { ok: true, status: 200, json: async () => ({}) }
    }
    // The points award reads the profile before it writes: a partial update on a missing document fails the whole
    // commit, so the read decides between a whole new profile and an increment (item 7, 24 Dec 2026).
    if (String(url).includes('/communityProfiles/')) {
      return { ok: true, status: 200, json: async () => fakeDoc({ uid: 'u1', points: 0 }) }
    }
    if (String(url).includes('/settings/app')) {
      return { ok: true, status: 200, json: async () => ({ fields: toFsDoc(settings) }) }
    }
    if (String(url).includes('/barcodeMisses/')) {
      if (!barcode) return { ok: false, status: 404, json: async () => ({}) }
      return { ok: true, status: 200, json: async () => fakeDoc(barcode) }
    }
    if (String(url).includes('/suggestions/')) {
      if (missingSuggestion) return { ok: false, status: 404, json: async () => ({}) }
      return { ok: true, status: 200, json: async () => fakeDoc(suggestion) }
    }
    return { ok: false, status: 404, json: async () => ({}) }
  }
  return { calls, restore: () => { globalThis.fetch = previous } }
}

const base = 'https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents'
const path = 'projects/p/databases/(default)/documents'
const headers = {}

test('accepting a suggestion writes the decision, the ledger row, the balance and the message in one commit', async () => {
  const { reviewSuggestion } = await import('../server/_suggestions.js')
  const stub = stubFetch({
    suggestion: { uid: 'u1', type: 'product', text: 'منتج ناقص', status: 'pending' },
    settings: { communityPointsRules: { suggestionApprove: 15 } }
  })
  try {
    const result = await reviewSuggestion({
      base, path, headers, suggestionId: 's1', decision: 'accepted',
      source: 'https://example.com/source', staff: { email: 'owner@rafeeq' }, now: '2026-12-15T18:05:00.000Z'
    })
    assert.equal(result.status, 200)
    assert.equal(result.points, 15)
    assert.equal(stub.calls.commits.length, 1)
    const writes = stub.calls.commits[0].writes
    const row = writes.find(w => w.update.name.endsWith('/suggestions/s1'))
    assert.equal(row.update.fields.status.stringValue, 'accepted')
    assert.equal(row.update.fields.review.mapValue.fields.source.stringValue, 'https://example.com/source')
    assert.equal(row.update.fields.points.mapValue.fields.awarded.integerValue, '15')
    assert.equal(row.currentDocument.updateTime, '2026-12-15T18:00:00.000000Z')
    const ledger = writes.find(w => w.update.name.includes('/pointsLedger/'))
    assert.ok(ledger, 'a ledger row is part of the same commit')
    assert.match(ledger.update.name, /u1_suggestion_s1$/)
    assert.equal(ledger.update.fields.delta.integerValue, '15')
    const profile = writes.find(w => w.update.name.endsWith('/communityProfiles/u1'))
    assert.equal(profile.updateTransforms[0].fieldPath, 'points')
    assert.equal(profile.updateTransforms[0].increment.integerValue, '15')
    assert.ok(writes.some(w => w.update.name.includes('/pointsBalances/u1')))
    assert.ok(writes.some(w => w.update.name.includes('/pointsMonths/')))
    const message = writes.find(w => w.update.name.includes('/messages/'))
    assert.deepEqual(message.update.fields.toUids.arrayValue.values.map(v => v.stringValue), ['u1'])
    assert.match(message.update.fields.title.stringValue, /15/)
    // 16 Dec 2026, Muse's final copy: the reward message no longer prints the raw suggestion type at the reader,
    // so the body is the approved line and the type must not appear in it.
    assert.equal(message.update.fields.body.stringValue, 'اقتراحك اتقبل، والنقاط دخلت حسابك. شكرًا إنك بتكبّر رفيق.')
    assert.equal(message.update.fields.body.stringValue.includes('منتج ناقص'), false)
    assert.ok(writes.some(w => w.update.name.includes('/auditLog/')))
  } finally { stub.restore() }
})

test('rejecting writes the decision and no points at all', async () => {
  const { reviewSuggestion } = await import('../server/_suggestions.js')
  const stub = stubFetch({ suggestion: { uid: 'u1', type: 'error', text: 'معلومة غلط', status: 'pending' } })
  try {
    const result = await reviewSuggestion({
      base, path, headers, suggestionId: 's2', decision: 'rejected', reasonCode: 'no_source', note: 'مفيش دليل', staff: { email: 'owner@rafeeq' }
    })
    assert.equal(result.status, 200)
    assert.equal(result.points, 0)
    const writes = stub.calls.commits[0].writes
    assert.equal(writes.length, 2)
    assert.ok(!writes.some(w => w.update.name.includes('/pointsLedger/')))
    const row = writes.find(w => w.update.name.endsWith('/suggestions/s2'))
    assert.equal(row.update.fields.status.stringValue, 'rejected')
    assert.equal(row.update.fields.review.mapValue.fields.reasonCode.stringValue, 'no_source')
  } finally { stub.restore() }
})

test('a row that was already reviewed is not reviewed again', async () => {
  const { reviewSuggestion } = await import('../server/_suggestions.js')
  const stub = stubFetch({ suggestion: { uid: 'u1', type: 'general', text: 'فكرة', status: 'accepted' } })
  try {
    const result = await reviewSuggestion({ base, path, headers, suggestionId: 's3', decision: 'accepted', source: 'https://example.com/a', staff: { email: 'x@y' } })
    assert.equal(result.status, 409)
    assert.equal(stub.calls.commits.length, 0)
  } finally { stub.restore() }
})

test('a missing source is refused before anything is written', async () => {
  const { reviewSuggestion } = await import('../server/_suggestions.js')
  const stub = stubFetch({ suggestion: { uid: 'u1', type: 'general', text: 'فكرة', status: 'pending' } })
  try {
    const result = await reviewSuggestion({ base, path, headers, suggestionId: 's4', decision: 'accepted', source: 'x', staff: { email: 'x@y' } })
    assert.equal(result.status, 400)
    assert.equal(stub.calls.commits.length, 0)
  } finally { stub.restore() }
})

test('a barcode reported twice is one row with a counter of two', async () => {
  const { countBarcodeMiss, barcodeMissId } = await import('../server/_suggestions.js')
  const first = stubFetch({ barcode: null })
  try {
    const result = await countBarcodeMiss({ base, path, headers, gtin: '6221007007050', name: 'شاي', now: '2026-12-15T18:00:00.000Z' })
    assert.equal(result.status, 200)
    assert.equal(result.count, 1)
    const write = first.calls.commits[0].writes[0]
    assert.ok(write.update.name.endsWith(`/barcodeMisses/${barcodeMissId('6221007007050')}`))
    assert.equal(write.update.fields.count.integerValue, '1')
    assert.equal(write.currentDocument.exists, false)
  } finally { first.restore() }

  const second = stubFetch({ barcode: { gtin: '6221007007050', count: 4, name: 'شاي' } })
  try {
    const result = await countBarcodeMiss({ base, path, headers, gtin: '6221007007050', name: 'اسم تاني' })
    assert.equal(result.count, 5)
    const write = second.calls.commits[0].writes[0]
    assert.equal(write.update.fields.count.integerValue, '5')
    assert.equal(write.update.fields.name, undefined, 'a later report does not rename a code that already has a name')
    assert.equal(write.updateTransforms[0].fieldPath, 'lastAt')
  } finally { second.restore() }
})

test('a barcode that is not a barcode is refused', async () => {
  const { countBarcodeMiss } = await import('../server/_suggestions.js')
  const result = await countBarcodeMiss({ base, path, headers, gtin: '12ab' })
  assert.equal(result.status, 400)
})

// ---------- discarding ----------
test('discarding keeps the row: status, who, when, why, and an audit line — in one commit', async () => {
  const { discardRow } = await import('../server/_suggestions.js')
  const stub = stubFetch({ suggestion: { uid: 'u1', type: 'product', text: 'منتج ناقص', status: 'pending' } })
  try {
    const result = await discardRow({ base, path, headers, collection: 'suggestions', id: 's1', reason: 'مكرر', staff: { email: 'owner@rafeeq' }, now: '2026-12-16T08:00:00.000Z' })
    assert.equal(result.status, 200)
    const writes = stub.calls.commits[0].writes
    const row = writes.find(w => w.update.name.endsWith('/suggestions/s1'))
    assert.equal(row.update.fields.status.stringValue, 'discarded')
    assert.equal(row.update.fields.discardedBy.stringValue, 'owner@rafeeq')
    assert.equal(row.update.fields.discardedAt.stringValue, '2026-12-16T08:00:00.000Z')
    assert.equal(row.update.fields.discardReason.stringValue, 'مكرر')
    assert.equal(row.currentDocument.updateTime, '2026-12-15T18:00:00.000000Z')
    assert.ok(!row.updateMask.fieldPaths.includes('text'), 'the text a reviewer read is never rewritten')
    const audit = writes.find(w => w.update.name.includes('/auditLog/'))
    assert.equal(audit.update.fields.action.stringValue, 'suggestion_discard')
  } finally { stub.restore() }
})

test('a row that was already discarded, or already reviewed, is not discarded again', async () => {
  const { discardRow } = await import('../server/_suggestions.js')
  const gone = stubFetch({ suggestion: { uid: 'u1', type: 'product', text: 'x', status: 'discarded' } })
  try {
    assert.equal((await discardRow({ base, path, headers, collection: 'suggestions', id: 's1', staff: { email: 'a@b' } })).status, 409)
  } finally { gone.restore() }
  const accepted = stubFetch({ suggestion: { uid: 'u1', type: 'product', text: 'x', status: 'accepted' } })
  try {
    assert.equal((await discardRow({ base, path, headers, collection: 'suggestions', id: 's1', staff: { email: 'a@b' } })).status, 409)
  } finally { accepted.restore() }
})

test('a barcode report can be discarded too, and an unknown collection is refused', async () => {
  const { discardRow } = await import('../server/_suggestions.js')
  const stub = stubFetch({ barcode: { gtin: '6221007007050', count: 2 } })
  try {
    assert.equal((await discardRow({ base, path, headers, collection: 'barcodeMisses', id: 'abc', staff: { email: 'a@b' } })).status, 200)
    const row = stub.calls.commits[0].writes.find(w => w.update.name.endsWith('/barcodeMisses/abc'))
    assert.equal(row.update.fields.status.stringValue, 'discarded')
  } finally { stub.restore() }
  assert.equal((await discardRow({ base, path, headers, collection: 'products', id: 'x', staff: { email: 'a@b' } })).status, 400)
})
