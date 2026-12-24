// The six P1 findings from the 25 Dec review. One test each, red before the fix.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8')

// 1. The daily AI counter is the lock: a request may only reach the model after it has won the write that counts it.
test('a lost quota write is retried, and a request that cannot win the counter does not reach the model', async () => {
  const { claimAiQuota } = await import('../api/ai.js')
  const ROOT = 'https://fs.example/v1/projects/p/databases/(default)/documents'
  const json = body => ({ ok: true, json: async () => body })
  const doc = count => ({ name: `${ROOT}/rateLimits/ai_u1_2026-12-25`, updateTime: 'T' + count, fields: { count: { integerValue: String(count) } } })

  // First write loses the race, the second wins: the request still gets its question, and the count it wrote is 2.
  const state = { count: 1, patches: 0, written: [] }
  const fetcher = async (url, opts = {}) => {
    if ((opts.method || 'GET') === 'GET') return json(doc(state.count))
    state.patches += 1
    if (state.patches === 1) { state.count = 2; return { ok: false, status: 409, json: async () => ({}) } }
    const fields = JSON.parse(opts.body).fields
    state.written.push(Number(fields.count.integerValue))
    state.count = Number(fields.count.integerValue)
    return json({})
  }
  const won = await claimAiQuota({ base: ROOT, headers: {}, rlId: 'ai_u1_2026-12-25', fields: { uid: 'u1', date: '2026-12-25' }, dailyLimit: 10, fetcher })
  assert.equal(won.ok, true)
  assert.equal(state.patches, 2, 'the lost write is retried rather than ignored')
  assert.deepEqual(state.written, [3], 'the retry writes the count it read, not the stale one')
  assert.equal(won.used, 2)

  // Every write loses: the request is refused instead of calling Gemini on a counter it never held.
  const alwaysLoses = async (url, opts = {}) => ((opts.method || 'GET') === 'GET'
    ? json(doc(0))
    : { ok: false, status: 409, json: async () => ({}) })
  const lost = await claimAiQuota({ base: ROOT, headers: {}, rlId: 'ai_u1_2026-12-25', fields: { uid: 'u1', date: '2026-12-25' }, dailyLimit: 10, fetcher: alwaysLoses })
  assert.equal(lost.ok, false)
  assert.equal(lost.reason, 'claim_lost')

  // At the limit nothing is written at all.
  const atLimit = async (url, opts = {}) => {
    if ((opts.method || 'GET') !== 'GET') throw new Error('no write may happen at the limit')
    return json(doc(10))
  }
  const refused = await claimAiQuota({ base: ROOT, headers: {}, rlId: 'ai_u1_2026-12-25', fields: { uid: 'u1', date: '2026-12-25' }, dailyLimit: 10, fetcher: atLimit })
  assert.equal(refused.ok, false)
  assert.equal(refused.reason, 'daily_limit')

  // The route acts on all three answers.
  const source = read('api/ai.js')
  assert.match(source, /await claimAiQuota\(/, 'the route uses the claim')
  assert.match(source, /if \(!claim\.ok\)/, 'and falls back when the claim is refused')
})

// 2. Security headers on the file both hosts are built from.
test('public/_headers carries an enforcing policy, and the cache rules stay', () => {
  const headers = read('public/_headers')
  const block = headers.slice(0, headers.indexOf('\n# ') === -1 ? headers.length : headers.indexOf('\n# '))
  const policy = (headers.match(/^\s*Content-Security-Policy:\s*(.+)$/m) || [])[1] || ''
  assert.ok(policy, 'an enforcing Content-Security-Policy is there')
  assert.doesNotMatch(headers, /Content-Security-Policy-Report-Only/, 'the policy is enforced, not only reported')
  for (const directive of ["default-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'self'"]) {
    assert.ok(policy.includes(directive), `the policy carries ${directive}`)
  }
  // The dashboard and the site are built from this one file, so every origin either of them calls has to be named.
  for (const origin of [
    'https://firestore.googleapis.com',
    'https://identitytoolkit.googleapis.com',
    'https://securetoken.googleapis.com',
    'https://rafeeq-22196.firebaseapp.com',
    'https://www.gstatic.com',
    // The dashboard project has no API of its own: its admin calls cross to the site origin.
    'https://rafeeq-eg.pages.dev',
    'https://api.github.com',
    'https://api.aladhan.com',
    'https://nominatim.openstreetmap.org'
  ]) assert.ok(policy.includes(origin), `the policy allows ${origin}`)
  assert.ok(/img-src[^;]*https:/.test(policy), 'product and brand images come from many hosts')
  assert.ok(/worker-src[^;]*'self'/.test(policy), 'the service workers load from this origin')
  for (const line of ['X-Frame-Options: SAMEORIGIN', 'X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin', 'Strict-Transport-Security: max-age=']) {
    assert.ok(headers.includes(line), `the file carries ${line}`)
  }
  // The dashboard previews the app in a same-origin frame, and a denied frame would break it.
  assert.ok(!/X-Frame-Options: DENY/.test(headers), 'the same-origin preview frame still works')
  assert.match(headers, /^\/build-info\.json$/m)
  assert.match(headers, /no-store/)
  assert.ok(block.length > 0)
})

// 3. A community action asks for the community box, not the ticket box.
test('community moderation asks for the community permission, and a community moderator reaches it', () => {
  const source = read('server/_rewards.js')
  assert.doesNotMatch(source, /action\.startsWith\('points_catalog'\)\?null:'tickets'/, 'the ticket box no longer decides community actions')
  assert.match(source, /requireStaff\(req,\s*action\.startsWith\('points_catalog'\)\s*\?\s*null\s*:\s*'community'\s*,\s*\{\s*communityMod:\s*true\s*\}\)/,
    'the fall-through asks for community, with the moderator rule the community screen uses')
})

// 4. A subcollection over 500 rows must page, not throw: the account would never delete.
test('a child collection over one page is read to the end instead of failing the deletion', async () => {
  const { listChildren } = await import('../api/account.js')
  const BASE = 'https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents'
  // Firestore names documents without the https prefix, and the scope check compares against the stripped base.
  const NAME = 'projects/p/databases/(default)/documents'
  const page = (from, to, token) => ({
    ok: true,
    json: async () => ({
      documents: Array.from({ length: to - from }, (_, i) => ({ name: `${NAME}/users/u1/tickets/t${from + i}`, fields: {} })),
      ...(token ? { nextPageToken: token } : {})
    })
  })
  const seen = []
  const fetcher = async url => {
    seen.push(url)
    if (!url.includes('pageToken=')) return page(0, 500, 'NEXT')
    return page(500, 700)
  }
  const rows = await listChildren(BASE, {}, 'users/u1', 'tickets', fetcher)
  assert.equal(rows.length, 700, 'both pages are returned')
  assert.equal(seen.length, 2)
  assert.match(seen[1], /pageToken=NEXT/)
  assert.ok(rows.every(d => d.name.startsWith(`${NAME}/users/u1/tickets/`)), 'the scope check still runs on every page')
})

// 5. The grant listener follows the identity, and a cached grant cannot hang the screen.
test('an identity switch stops the previous grant listener', async () => {
  const { watchAuthRole } = await import('../src/admin/authRoleSource.js')
  const stops = []
  let auth
  watchAuthRole({
    watchAuth: next => { auth = next; return () => {} },
    watchRole: (email, next) => { next({ metadata: { fromCache: false }, data: () => ({ role: 'admin', perms: {} }) }); return () => {} },
    watchGrant: email => () => stops.push(email),
    isOwner: () => false,
    onState: () => {},
    setTimer: () => 1,
    clearTimer: () => {}
  })
  auth({ email: 'first@example.test', emailVerified: true })
  auth({ email: 'second@example.test', emailVerified: true })
  assert.deepEqual(stops, ['first@example.test'], 'the first identity\'s grant watch is released')
})

test('a grant snapshot that only comes from the cache falls through to the staff record instead of hanging', async () => {
  const { watchAuthRole } = await import('../src/admin/authRoleSource.js')
  const states = []
  const timers = []
  let auth, roleCalled = 0
  watchAuthRole({
    watchAuth: next => { auth = next; return () => {} },
    watchRole: (email, next) => { roleCalled += 1; next({ metadata: { fromCache: false }, data: () => ({ role: 'admin', perms: { community: true } }) }); return () => {} },
    watchGrant: (email, next) => { next({ metadata: { fromCache: true }, data: () => ({ active: true }) }); return () => {} },
    isOwner: () => false,
    onState: state => states.push(state),
    setTimer: fn => { timers.push(fn); return timers.length },
    clearTimer: () => {}
  })
  auth({ email: 'staffer@example.test', emailVerified: true })
  assert.equal(roleCalled, 0, 'a cached grant is not a grant decision')
  assert.equal(states.at(-1).loading, true, 'the screen is told it is waiting')
  assert.ok(timers.length > 0, 'the wait is bounded')
  timers.forEach(fn => fn())
  assert.equal(roleCalled, 1, 'the staff record decides once the wait runs out')
  assert.equal(states.at(-1).role, 'admin')
})

// 6. One auditLog shape: a Timestamp for ts, and the same name for the person who did it.
test('the dashboard writes an audit timestamp, not an ISO string', () => {
  const source = read('src/admin/AdminAI.jsx')
  assert.doesNotMatch(source, /ts:\s*new Date\(\)\.toISOString\(\)/, 'auditLog.ts is a Timestamp like every other writer')
  assert.match(source, /ts:\s*serverTimestamp\(\)/)
  assert.match(source, /import \{[^}]*serverTimestamp[^}]*\} from 'firebase\/firestore'/)
})

test('the referral backfill names the actor the way the rest of the log does', () => {
  const source = read('server/_referralBackfill.js')
  const row = source.slice(source.indexOf("action: 'admin_referral_backfill'"), source.indexOf("action: 'admin_referral_backfill'") + 220)
  assert.match(row, /\bby:/, 'the log field is `by`')
  assert.doesNotMatch(row, /\bactor:/, 'not `actor`')
})
