import test from 'node:test'
import assert from 'node:assert/strict'
import { createSnapshotHandlers, summarizeLaunchAccounts, mergeSummary, encodeSummary, decodeSummary, secretMatches, eventCountQuery, userCountQuery, LAUNCH_CUTOFF_MS, MIN_RUN_GAP_MS } from '../server/_statsSnapshot.js'

const SECRET = 'test-snapshot-secret-0123456789abcdef'
const after = LAUNCH_CUTOFF_MS + 1000, before = LAUNCH_CUTOFF_MS - 1000
const accounts = [
  { localId: 'a', createdAt: String(after), providerUserInfo: [{ providerId: 'google.com' }] },
  { localId: 'b', createdAt: String(after), providerUserInfo: [] },
  { localId: 'c', createdAt: String(before), providerUserInfo: [{ providerId: 'google.com' }] },
  { localId: 'd', createdAt: String(after), providerUserInfo: [], email: 'x@y.z' },
  { localId: 'e', createdAt: String(after), providerUserInfo: [], customAuth: true }
]
const res = () => { const r = { code: 200, body: null, status(c) { r.code = c; return r }, json(b) { r.body = b; return r }, setHeader() {} }; return r }
const aggregate = n => ({ ok: true, status: 200, json: async () => [{ result: { aggregateFields: { n: { integerValue: String(n) } } } }] })

test('launch account summary counts Google and anonymous separately, only since launch', () => {
  assert.deepEqual(summarizeLaunchAccounts(accounts), { usersTotal: 4, usersGoogle: 1, usersAnonymous: 1 })
})

test('secret check needs a long exact bearer value and never accepts empty', () => {
  assert.equal(secretMatches('Bearer ' + SECRET, SECRET), true)
  assert.equal(secretMatches('Bearer nope', SECRET), false)
  assert.equal(secretMatches('', SECRET), false)
  assert.equal(secretMatches('Bearer ', ''), false)
  assert.equal(secretMatches('Bearer short', 'short'), false)
})

test('failed keys keep the previous value and are flagged, never zero', () => {
  const previous = { usersTotal: 10, installs: 5, keyAsOf: { installs: 'old' } }
  const merged = mergeSummary(previous, { values: { usersTotal: 12 } }, 1000)
  assert.equal(merged.usersTotal, 12); assert.equal(merged.ok.usersTotal, true)
  assert.equal(merged.installs, 5); assert.equal(merged.ok.installs, false); assert.equal(merged.keyAsOf.installs, 'old')
  assert.equal(merged.landingVisits, null)
})

test('summary round-trips through the Firestore encoding', () => {
  const merged = mergeSummary(null, { values: { usersTotal: 3, usersGoogle: 1, usersAnonymous: 2, installs: 0, eventsTotal: 9, landingVisits: 4 } }, 5000)
  const back = decodeSummary(encodeSummary(merged))
  assert.equal(back.usersTotal, 3); assert.equal(back.installs, 0); assert.equal(back.ok.eventsTotal, true); assert.equal(back.asOf, merged.asOf)
})

test('event count queries are launch-bound aggregations', () => {
  const q = eventCountQuery('install').structuredAggregationQuery
  assert.equal(q.aggregations[0].count !== undefined, true)
  assert.equal(q.structuredQuery.from[0].collectionId, 'events')
  assert.equal(q.structuredQuery.where.compositeFilter.filters[1].fieldFilter.value.timestampValue, '2026-12-02T19:43:00.000Z')
})

// The 400 that blanked four people counts for four days: RunAggregationQuery wants `aggregations` as a sibling of
// `structuredQuery`. Nested inside it, Firestore answers "Unknown name aggregations at 'structured_aggregation_query
// .structured_query'" and every count is lost. Both builders are pinned here so the shape cannot drift back.
const shapeOf = q => {
  const body = q.structuredAggregationQuery
  assert.deepEqual(Object.keys(body).sort(), ['aggregations', 'structuredQuery'])
  assert.equal('aggregations' in body.structuredQuery, false)
  assert.deepEqual(body.aggregations, [{ alias: 'n', count: {} }])
  assert.equal(JSON.stringify(body.structuredQuery).includes('aggregations'), false)
  return body.structuredQuery
}

test('both count builders put aggregations beside structuredQuery, never inside it', () => {
  const events = shapeOf(eventCountQuery('install'))
  assert.equal(events.from[0].collectionId, 'events')
  assert.equal(shapeOf(eventCountQuery(null)).from[0].collectionId, 'events')
  const users = shapeOf(userCountQuery('google.com'))
  assert.equal(users.from[0].collectionId, 'users')
  assert.deepEqual(users.where, { fieldFilter: { field: { fieldPath: 'provider' }, op: 'EQUAL', value: { stringValue: 'google.com' } } })
  const everyone = shapeOf(userCountQuery())
  assert.equal(everyone.from[0].collectionId, 'users')
  assert.equal('where' in everyone, false)
})

function harness({ stored = null, failAggregate = null, quotaOnRead = false, failAll = false } = {}) {
  const calls = []
  let doc = stored
  const fetcher = async (url, init = {}) => {
    calls.push(`${init.method || 'GET'} ${url.split('/documents')[1] || url}`)
    if (url.includes(':runAggregationQuery')) {
      if (failAll) return { ok: false, status: 500, json: async () => ({}) }
      const body = JSON.parse(init.body).structuredAggregationQuery.structuredQuery.where
      const p = body.compositeFilter?.filters?.[0]?.fieldFilter?.value?.stringValue || 'all'
      if (failAggregate === p) return { ok: false, status: 500, json: async () => ({}) }
      return aggregate({ install: 7, landing_visit: 11, all: 100 }[p])
    }
    if (url.endsWith('/internalStats/summary') && (init.method || 'GET') === 'GET') {
      if (quotaOnRead) return { ok: false, status: 429, json: async () => ({}) }
      return doc ? { ok: true, status: 200, json: async () => doc } : { ok: false, status: 404, json: async () => ({}) }
    }
    if (url.endsWith('/internalStats/summary') && init.method === 'PATCH') { doc = JSON.parse(init.body); return { ok: true, status: 200, json: async () => doc } }
    throw new Error('unexpected ' + url)
  }
  const handlers = createSnapshotHandlers({
    fetcher, serviceAccount: () => ({ project_id: 'p' }), accessToken: async () => 't', now: () => LAUNCH_CUTOFF_MS + 10 * 3600000,
    env: () => ({ SNAPSHOT_SECRET: SECRET }), listAccounts: async () => ({ users: accounts, truncated: false }),
    staff: async req => req.headers.authorization === 'Bearer owner' ? { ok: true } : { ok: false, status: 401, error: 'Unauthorized' }
  })
  return { handlers, calls, doc: () => doc }
}

test('snapshot rejects a missing or wrong secret before touching anything', async () => {
  const h = harness(); const r = res()
  await h.handlers.handleStatsSnapshot({ headers: { authorization: 'Bearer wrong' } }, r)
  assert.equal(r.code, 401); assert.equal(h.calls.length, 0)
})

test('snapshot writes one summary document with all keys', async () => {
  const h = harness(); const r = res()
  await h.handlers.handleStatsSnapshot({ headers: { authorization: 'Bearer ' + SECRET } }, r)
  assert.equal(r.code, 200); assert.equal(r.body.ok, true)
  const stored = decodeSummary(h.doc())
  assert.deepEqual([stored.usersTotal, stored.usersGoogle, stored.usersAnonymous, stored.installs, stored.eventsTotal], [4, 1, 1, 7, 100])
  // landing_visit is no longer counted (visit logging stopped 04/12); the stored key is left untouched
  assert.equal(stored.landingVisits ?? null, null)
  assert.equal(h.calls.filter(c => c.startsWith('PATCH')).length, 1)
})

test('a failed event query keeps its previous number', async () => {
  const stored = encodeSummary({ asOf: new Date(LAUNCH_CUTOFF_MS).toISOString(), installs: 3, ok: { installs: true }, keyAsOf: { installs: 'x' } })
  const h = harness({ stored, failAggregate: 'install' }); const r = res()
  await h.handlers.handleStatsSnapshot({ headers: { authorization: 'Bearer ' + SECRET } }, r)
  const out = decodeSummary(h.doc())
  assert.equal(out.installs, 3); assert.equal(out.ok.installs, false); assert.equal(out.eventsTotal, 100)
})

test('a run inside the minimum gap does nothing', async () => {
  const stored = encodeSummary({ asOf: new Date(LAUNCH_CUTOFF_MS + 10 * 3600000 - MIN_RUN_GAP_MS + 1000).toISOString(), ok: {}, keyAsOf: {} })
  const h = harness({ stored }); const r = res()
  await h.handlers.handleStatsSnapshot({ headers: { authorization: 'Bearer ' + SECRET } }, r)
  assert.equal(r.body.skipped, 'recent'); assert.equal(h.calls.some(c => c.startsWith('PATCH') || c.includes('Aggregation')), false)
})

test('quota exhaustion stops quietly with no write', async () => {
  const h = harness({ quotaOnRead: true }); const r = res()
  await h.handlers.handleStatsSnapshot({ headers: { authorization: 'Bearer ' + SECRET } }, r)
  assert.equal(r.body.skipped, 'quota'); assert.equal(h.calls.some(c => c.startsWith('PATCH')), false)
})

// Re-pinned with the parent's approval. The endpoint counts on open now, so quota shows up where the counting happens,
// not in the stored-document read. Before: quota on the document read had to answer ok:false with reason 'quota'.
// After: still staff-only, still 200, and a key the counts could not answer is null and flagged while the keys that
// could be counted still come back. Never zero, and never a stored number presented as current.
test('summary endpoint is staff only and keeps unanswered keys null, never zero', async () => {
  const h = harness({ quotaOnRead: true })
  const denied = res(); await h.handlers.handleStatsSummary({ headers: {} }, denied); assert.equal(denied.code, 401)
  const r = res(); await h.handlers.handleStatsSummary({ headers: { authorization: 'Bearer owner' } }, r)
  assert.equal(r.code, 200); assert.equal(r.body.ok, true); assert.equal(r.body.live, true)
  assert.equal(r.body.summary.usersTotal, null); assert.equal(r.body.summary.ok.usersTotal, false)
  assert.equal(r.body.summary.installs, 7); assert.equal(r.body.summary.ok.installs, true)
})

// Re-pinned with the parent's approval: the summary endpoint no longer serves the stored document, it counts on open.
// Before: asserted the stored document's numbers came back. After: the same endpoint must answer with live counts, and
// with the stored summary labelled live:false only when nothing could be counted.
test('summary endpoint counts live on open and falls back to the stored summary when nothing can be counted', async () => {
  const stored = encodeSummary(mergeSummary(null, { values: { usersTotal: 2, usersGoogle: 1, usersAnonymous: 1, installs: 1, eventsTotal: 5, landingVisits: 2 } }, 1000))
  const live = harness({ stored }); const r = res()
  await live.handlers.handleStatsSummary({ headers: { authorization: 'Bearer owner' } }, r)
  assert.equal(r.body.ok, true); assert.equal(r.body.live, true)
  assert.equal(r.body.summary.installs, 7); assert.equal(r.body.summary.eventsTotal, 100)
  assert.equal(r.body.summary.usersTotal, null); assert.equal(r.body.summary.ok.usersTotal, false)
  assert.equal(r.body.summary.usersUnsplit, null)
  const dead = harness({ stored, failAll: true }); const r2 = res()
  await dead.handlers.handleStatsSummary({ headers: { authorization: 'Bearer owner' } }, r2)
  assert.equal(r2.body.ok, true); assert.equal(r2.body.live, false); assert.equal(r2.body.summary.usersGoogle, 1)
})

// Production-only counts. Rows from before the build that stamped env carry no env, so filtering on it drops them
// without any date guess, and the query needs the matching indexes.
test('prod-only event counts filter on env == prod and keep the launch cutoff', () => {
  const where = eventCountQuery('install', LAUNCH_CUTOFF_MS, true).structuredAggregationQuery.structuredQuery.where.compositeFilter.filters
  assert.deepEqual(where.map(f => f.fieldFilter.field.fieldPath), ['env', 'p', 'ts'])
  assert.equal(where[0].fieldFilter.value.stringValue, 'prod')
  const total = eventCountQuery('', LAUNCH_CUTOFF_MS, true).structuredAggregationQuery.structuredQuery.where.compositeFilter.filters
  assert.deepEqual(total.map(f => f.fieldFilter.field.fieldPath), ['env', 'ts'])
  // The default is unchanged, so the unfiltered keys mean what they always meant.
  const plain = eventCountQuery('install').structuredAggregationQuery.structuredQuery.where.compositeFilter.filters
  assert.deepEqual(plain.map(f => f.fieldFilter.field.fieldPath), ['p', 'ts'])
})

test('the indexes the prod-only counts need are declared', async () => {
  const fs = await import('node:fs')
  const idx = JSON.parse(fs.readFileSync(new URL('../firestore.indexes.json', import.meta.url), 'utf8')).indexes
  const has = fields => idx.some(i => i.collectionGroup === 'events' && i.fields.map(f => f.fieldPath).join() === fields)
  assert.ok(has('p,ts') && has('env,ts') && has('env,p,ts'))
})
