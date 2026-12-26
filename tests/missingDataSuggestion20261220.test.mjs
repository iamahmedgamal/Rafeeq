// What «اسأل رفيق» files when the data has no answer.
//
// Ahmed, 20 Dec 2026: a question the assistant cannot answer from the data must not become an invention and must not
// vanish. It becomes a row in the queue the dashboard already has, and a person decides. The value is the question,
// never something the model made up, and the row records what the assistant actually looked in - a row that says
// «missing» without a search behind it is noise.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { STATION_STATES, SUGGESTION_TYPES, TARGET_KINDS, TARGET_KIND_LABELS, MISSING_KINDS, reviewProblem, splitMissingMarker, missingSuggestion, stationCoordinateProblem, SUGGESTION_LIMITS } from '../src/utils/suggestions.js'

const read = rel => readFileSync(new URL('../' + rel, import.meta.url), 'utf8')

test('the queue has the kind, and the kinds of data a question can be missing from', () => {
  assert.equal(SUGGESTION_TYPES.missing, 'ناقص في الداتا')
  for (const kind of ['station', 'fare', 'company']) {
    assert.ok(TARGET_KINDS.includes(kind), `${kind} is not a target kind`)
    assert.ok(TARGET_KIND_LABELS[kind], `${kind} has no label`)
  }
  assert.deepEqual([...MISSING_KINDS].sort(), ['company', 'fare', 'route', 'service', 'station'])
})

test('the marker is read out of the answer and never left in it', () => {
  const answer = 'الخط ده مش عندنا في البيانات.\n\n[[missing:route]]خط ٩٥٤ من الجيزة للمعادي[[/missing]]'
  const split = splitMissingMarker(answer)
  assert.equal(split.missing.kind, 'route')
  assert.equal(split.missing.value, 'خط ٩٥٤ من الجيزة للمعادي')
  assert.doesNotMatch(split.answer, /\[\[missing/)
  assert.match(split.answer, /الخط ده مش عندنا/)
  // An answer with no marker is the answer, untouched.
  assert.deepEqual(splitMissingMarker('تمام، دي الخطوات.'), { answer: 'تمام، دي الخطوات.', missing: null })
  // A kind outside the list is not a suggestion.
  assert.equal(splitMissingMarker('x [[missing:planet]]Mars[[/missing]]').missing, null)
})

test('the filed row carries the question, the search and the assistant behind it', () => {
  const filed = missingSuggestion({
    uid: 'u1',
    question: 'خط ٩٥٤ بيروح فين؟',
    answer: 'الخط ده مش عندنا.',
    searched: 'بيانات الخدمات الموثقة — مفيش مطابقة',
    missing: { kind: 'route', value: 'خط ٩٥٤' },
    conversationId: 'c1',
    now: Date.parse('2026-12-20T00:30:00Z'),
  })
  assert.ok(filed?.id)
  assert.equal(filed.doc.type, 'missing')
  assert.equal(filed.doc.status, 'pending')
  assert.equal(filed.doc.via, 'ai')
  assert.equal(filed.doc.payload.question, 'خط ٩٥٤ بيروح فين؟')
  assert.match(filed.doc.payload.searched, /الخدمات الموثقة/)
  assert.equal(filed.doc.target.label, 'خط ٩٥٤')
  assert.equal(filed.doc.conversationId, 'c1')
  // A question too short to be a value, and a missing value, both file nothing.
  assert.equal(missingSuggestion({ uid: 'u1', question: '؟', missing: { kind: 'route', value: 'x' } }), null)
  assert.equal(missingSuggestion({ uid: 'u1', question: 'سؤال طويل كفاية', missing: null }), null)
})

test('the endpoint strips the marker before answering, and files only when it looked', () => {
  const api = read('api/ai.js')
  assert.match(api, /splitMissingMarker\(gOut\.answer\)/, 'the answer is not split from its marker')
  assert.match(api, /answer, model: gOut\.model/, 'the response does not carry the stripped answer')
  // An empty data section is filed too, and says so: the prompt always carries one, and a question that matched
  // nothing is the likeliest missing row, not a reason to drop it.
  assert.match(api, /بيانات الخدمات الموثقة: مفيش أي مطابقة للسؤال/)
  // 21 Dec 2026: the write moved out of api/ai.js into server/_suggestionFiling.js, so the check follows it there.
  // The question is unchanged: the row is written under its own id.
  const filing = read('server/_suggestionFiling.js')
  assert.match(filing, /suggestions\/\$\{encodeURIComponent\(filed\.id\)\}/, 'the row is not written to the suggestions collection')
})

test('the row carries no client clock: the server stamps createdAt', () => {
  // 25 Dec 2026: the four rows the assistant had filed carried an ISO string while every row the app writes carries a
  // Timestamp. Firestore orders by type, so those rows landed in a different bucket from the app's, and the app's own
  // reader cast the string to a Timestamp and got 0. One type, written by the server: the row leaves this function
  // without a clock of its own, and the write asks for a transform.
  const filed = missingSuggestion({
    uid: 'u1', question: 'خط ٩٥٤ بيروح فين؟', answer: 'مش عندنا.',
    searched: 'بيانات الخدمات الموثقة', missing: { kind: 'route', value: 'خط ٩٥٤' },
    now: Date.parse('2026-12-20T00:30:00Z'),
  })
  assert.equal('createdAt' in filed.doc, false, 'the row still carries a client-side createdAt')
  const filing = read('server/_suggestionFiling.js')
  assert.match(filing, /serverTimestamp:\s*\['createdAt'\]/, 'the write does not ask for a server timestamp')
  const admin = read('server/_firebaseAdmin.js')
  assert.match(admin, /setToServerValue: 'REQUEST_TIME'/, 'nothing turns the request into a server timestamp')
  // The old rows are still readable: the queue sorts on the client and reads both a Timestamp and an ISO string.
  const screen = read('src/admin/AdminSuggestions.jsx')
  assert.match(screen, /typeof value === 'string' \? new Date\(value\)/, 'the queue no longer reads the old string rows')
  // Pagination keeps both sources sorted together by timestamp after loading each bounded page.
  assert.match(screen, /mergeSuggestionPages\(/, 'the queue must call its shared page merge')
  const queue = read('src/utils/suggestionQueuePage.js')
  assert.match(queue, /sort\(\(a, b\) => b\.at - a\.at\)/, 'the queue trusts the server order instead of sorting both kinds itself')
})

test('the server timestamp goes as one commit: the fields, then the transform', async () => {
  // The shape is the load-bearing part: a PATCH carries values only, so a request-time stamp has to be a transform in
  // a commit, and the stale value must not travel beside it. A stubbed fetch pins the body instead of trusting that
  // the helper was called.
  const { patchFields } = await import('../server/_firebaseAdmin.js')
  const calls = []
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url, opts) => { calls.push({ url, opts }); return { ok: true, status: 200, text: async () => '' } }
  try {
    await patchFields(
      'https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents',
      'suggestions/abc',
      { id: 'abc', text: 'x', createdAt: '2026-12-24T00:59:28.851Z' },
      { Authorization: 'Bearer t' },
      { mustExist: false, serverTimestamp: ['createdAt'] }
    )
  } finally { globalThis.fetch = realFetch }
  assert.equal(calls.length, 1)
  assert.match(calls[0].url, /\/documents:commit$/)
  const body = JSON.parse(calls[0].opts.body)
  assert.equal(body.writes.length, 2, 'the fields and the transform are not two writes of one commit')
  assert.equal(body.writes[0].update.name, 'projects/p/databases/(default)/documents/suggestions/abc')
  assert.equal('createdAt' in (body.writes[0].update.fields || {}), false, 'the stale createdAt still travels with the update')
  assert.equal(body.writes[0].update.fields.text.stringValue, 'x')
  assert.deepEqual(body.writes[1].transform, { document: 'projects/p/databases/(default)/documents/suggestions/abc', fieldTransforms: [{ fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' }] })
})

test('the dashboard shows the search and the assistant answer beside the question', () => {
  const screen = read('src/admin/AdminSuggestions.jsx')
  assert.match(screen, /row\.payload\?\.searched/)
  assert.match(screen, /row\.payload\?\.answer/)
  assert.ok(SUGGESTION_LIMITS.textMin > 0)
})

test('a missing station stays a candidate until a person types its coordinates', () => {
  const filed = missingSuggestion({
    uid: 'u1', question: 'محطة مترو الدقي فين؟', answer: 'مش عندنا.',
    searched: 'بيانات الخدمات الموثقة', missing: { kind: 'station', value: 'محطة الدقي' },
    now: Date.parse('2026-12-20T00:30:00Z'),
  })
  assert.equal(filed.doc.station.state, STATION_STATES.candidate)
  assert.equal(STATION_STATES.candidate, 'مرشّح')
  // No coordinates were invented for it.
  assert.equal(filed.doc.station.lat, undefined)

  // Acceptance without a point is refused, and so is a point that is not a place on earth.
  assert.match(reviewProblem({ decision: 'accepted', source: 'https://example.org/timetable', targetKind: 'station' }), /مرشّح/)
  assert.match(reviewProblem({ decision: 'accepted', source: 'https://example.org/timetable', targetKind: 'station', coords: { lat: '', lng: '' } }), /مرشّح/)
  assert.match(stationCoordinateProblem({ lat: 'abc', lng: '31.2' }), /أرقام/)
  assert.match(stationCoordinateProblem({ lat: '120', lng: '31.2' }), /خط العرض/)
  assert.equal(stationCoordinateProblem({ lat: '30.0384', lng: '31.2126' }), '')
  assert.equal(reviewProblem({ decision: 'accepted', source: 'https://example.org/timetable', targetKind: 'station', coords: { lat: '30.0384', lng: '31.2126' } }), '')
  // A route is not a station: it is accepted without coordinates.
  assert.equal(reviewProblem({ decision: 'accepted', source: 'https://example.org/timetable', targetKind: 'route' }), '')
})

test('the accepted station records who entered the point and when', () => {
  const server = read('server/_suggestions.js')
  assert.match(server, /targetKind === 'station'/)
  assert.match(server, /enteredBy: review\.by/)
  assert.match(server, /enteredAt: now/)
  assert.match(server, /state: STATION_STATES\.established/)
  const route = read('server/_suggestionsApi.js')
  assert.match(route, /coords: \{ lat, lng \}/, 'the route drops the coordinates the reviewer typed')
  const screen = read('src/admin/AdminSuggestions.jsx')
  assert.match(screen, /stationCoordinateProblem\(coords\)/, 'the screen lets an acceptance through without a point')
  assert.match(screen, /enteredBy/, 'the row does not show who placed the station')
})
