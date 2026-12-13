import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {
  RECONCILE_MAX_PER_RUN,
  changedFields,
  isReconcileDue,
  liveGraceUntil,
  reconcilePlan
} from '../server/_playReconcile.js'

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const NOW = Date.parse('2026-12-13T10:00:00.000Z')
const ALLOWED = ['rafeeq_pro_monthly', 'rafeeq_pro_yearly', 'rafeeq_pro_quarterly']

const google = (state, expiry, extra = {}) => ({
  subscriptionState: state,
  lineItems: [{ productId: 'rafeeq_pro_monthly', expiryTime: expiry }],
  acknowledgementState: 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED',
  startTime: '2026-11-20T10:00:00.000Z',
  ...extra
})

const playSub = (extra = {}) => ({
  uid: 'u1', email: 'a@b.c', tier: 'pro', status: 'active', packageName: 'Pro', source: 'google_play',
  playTokenId: 'token-id', playProductId: 'rafeeq_pro_monthly', playExpiresAt: '2026-12-20T10:00:00.000Z',
  startsAt: '2026-11-20T10:00:00.000Z', expiresAt: '2026-12-20T10:00:00.000Z',
  ...extra
})

test('a record is due when its term ends soon, ended recently, or is waiting on a person', () => {
  assert.equal(isReconcileDue(playSub({ expiresAt: '2026-12-13T11:30:00.000Z' }), NOW), true, 'ends within two hours')
  assert.equal(isReconcileDue(playSub({ expiresAt: '2026-12-12T12:00:00.000Z' }), NOW), true, 'ended within a day')
  assert.equal(isReconcileDue(playSub({ expiresAt: '2026-12-13T09:00:00.000Z' }), NOW), true, 'just ended')
  assert.equal(isReconcileDue(playSub({ expiresAt: '2027-01-05T00:00:00.000Z' }), NOW), false, 'a term a month out is the daily pass')
  assert.equal(isReconcileDue(playSub({ expiresAt: '2026-01-01T00:00:00.000Z' }), NOW), false, 'settled long ago')
  assert.equal(isReconcileDue(playSub({ needsOwnerReview: true, expiresAt: '2027-01-05T00:00:00.000Z' }), NOW), true)
  assert.equal(isReconcileDue(playSub({ expiresAt: '' }), NOW), true, 'nothing to reason from is a reason to ask')
  assert.equal(isReconcileDue(null, NOW), true)
})

test('a renewal extends the term to what Google reports', () => {
  const plan = reconcilePlan({ sub: playSub(), data: google('SUBSCRIPTION_STATE_ACTIVE', '2027-01-20T10:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.equal(plan.action, 'active')
  assert.equal(plan.patch.expiresAt, '2027-01-20T10:00:00.000Z')
  assert.equal(plan.patch.playExpiresAt, '2027-01-20T10:00:00.000Z')
  assert.equal(plan.patch.tier, 'pro')
  assert.equal(plan.patch.status, 'active')
  assert.equal(plan.patch.source, 'google_play')
  assert.equal(plan.changed.expiresAt, '2027-01-20T10:00:00.000Z', 'the expiry is what the app gates on')
  assert.equal(plan.changed.startsAt, undefined, 'a running term keeps the start it had')
})

test('the pass never writes a term Google did not report, and never shortens one the account holds', () => {
  const renewed = reconcilePlan({ sub: playSub(), data: google('SUBSCRIPTION_STATE_ACTIVE', '2027-01-20T10:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.ok(Date.parse(renewed.patch.expiresAt) <= Date.parse('2027-01-20T10:00:00.000Z'), 'never past Google')
  // An owner grant that runs longer than the Play purchase stays: reconciliation is not a refund of his own grant.
  const granted = reconcilePlan({ sub: playSub({ expiresAt: '2027-03-01T00:00:00.000Z', extendedBy: 'owner' }), data: google('SUBSCRIPTION_STATE_ACTIVE', '2027-01-20T10:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.equal(granted.patch.expiresAt, '2027-03-01T00:00:00.000Z')
  assert.equal(granted.changed.expiresAt, undefined)
  // A receipt term that runs longer than the Play purchase is carried, not overwritten.
  const carried = reconcilePlan({ sub: playSub({ source: 'google_play', carriedOverExpiresAt: '2027-04-01T00:00:00.000Z', carriedOverSource: 'instapay' }), data: google('SUBSCRIPTION_STATE_ACTIVE', '2027-01-20T10:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.equal(carried.patch.expiresAt, '2027-04-01T00:00:00.000Z')
  assert.equal(carried.patch.carriedOverExpiresAt, '2027-04-01T00:00:00.000Z')
  assert.equal(carried.patch.carriedOverSource, 'instapay')
})

test('the same Google answer twice changes nothing the second time', () => {
  const first = reconcilePlan({ sub: playSub(), data: google('SUBSCRIPTION_STATE_ACTIVE', '2027-01-20T10:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  const after = { ...playSub(), ...first.patch }
  const second = reconcilePlan({ sub: after, data: google('SUBSCRIPTION_STATE_ACTIVE', '2027-01-20T10:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.deepEqual(second.changed, {}, 'a repeat pass writes nothing')
  assert.equal(second.patch.expiresAt, first.patch.expiresAt, 'and it never compounds the term')
})

test('a refund or a run-out takes the Play term away and leaves what the account already holds', () => {
  const revoked = reconcilePlan({ sub: playSub({ expiresAt: '2026-12-13T09:00:00.000Z' }), data: google('SUBSCRIPTION_STATE_EXPIRED', '2026-12-13T09:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.equal(revoked.action, 'revoke')
  assert.equal(revoked.patch.tier, 'free')
  assert.equal(revoked.patch.status, 'expired')
  assert.equal(revoked.patch.expiresAt, new Date(NOW).toISOString())
  // A receipt term that still runs is not taken by a Play refund.
  const carried = reconcilePlan({
    sub: playSub({ expiresAt: '2026-12-13T09:00:00.000Z', carriedOverExpiresAt: '2027-02-01T00:00:00.000Z', carriedOverSource: 'instapay' }),
    data: google('SUBSCRIPTION_STATE_EXPIRED', '2026-12-13T09:00:00.000Z'), allowed: ALLOWED, nowMs: NOW
  })
  assert.equal(carried.action, 'carry')
  assert.equal(carried.patch.tier, 'pro')
  assert.equal(carried.patch.expiresAt, '2027-02-01T00:00:00.000Z')
  assert.equal(carried.patch.source, 'instapay')
  // A hold is Google saying the payment failed: the term is off, exactly as play_verify already treats it.
  const hold = reconcilePlan({ sub: playSub({ expiresAt: '2027-01-20T10:00:00.000Z' }), data: google('SUBSCRIPTION_STATE_ON_HOLD', '2027-01-20T10:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.equal(hold.action, 'revoke')
  // A record that is already down stays down without a rewrite every hour.
  const settled = reconcilePlan({ sub: playSub({ tier: 'free', status: 'expired', expiresAt: '2026-12-13T09:00:00.000Z' }), data: google('SUBSCRIPTION_STATE_EXPIRED', '2026-12-13T09:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.equal(settled.action, 'keep')
  assert.deepEqual(settled.changed, {})
})

test('a renewal grace an owner granted is not cut by a pass', () => {
  const sub = playSub({ expiresAt: '2026-12-12T10:00:00.000Z', graceForExpiry: '2026-12-12T10:00:00.000Z', graceUntil: '2026-12-15T10:00:00.000Z' })
  assert.ok(liveGraceUntil(sub, NOW) > NOW)
  const plan = reconcilePlan({ sub, data: google('SUBSCRIPTION_STATE_EXPIRED', '2026-12-12T10:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.equal(plan.action, 'grace')
  assert.equal(plan.patch.tier, 'pro')
  assert.equal(plan.patch.status, 'active')
  assert.equal(plan.patch.expiresAt, undefined, 'the grace keeps its own end date')
  // A grace granted for a term that has since moved does not apply.
  assert.equal(liveGraceUntil(playSub({ expiresAt: '2026-12-20T10:00:00.000Z', graceForExpiry: '2026-12-12T10:00:00.000Z', graceUntil: '2026-12-15T10:00:00.000Z' }), NOW), 0)
  // And nothing beyond the 72 hours the client accepts.
  assert.equal(liveGraceUntil(playSub({ expiresAt: '2026-12-12T10:00:00.000Z', graceForExpiry: '2026-12-12T10:00:00.000Z', graceUntil: '2026-12-20T10:00:00.000Z' }), NOW), 0)
})

test('silence from Google never takes a term away, and a purchase Google does not know is only settled once the term ran out', () => {
  assert.equal(reconcilePlan({ sub: playSub(), error: 'network', allowed: ALLOWED, nowMs: NOW }).action, 'keep')
  assert.equal(reconcilePlan({ sub: playSub(), error: 503, allowed: ALLOWED, nowMs: NOW }).action, 'keep')
  assert.equal(reconcilePlan({ sub: playSub(), error: 'no_token', allowed: ALLOWED, nowMs: NOW }).action, 'keep')
  // Our own credentials failing is the owner's problem to see, never the payer's term to lose.
  assert.equal(reconcilePlan({ sub: playSub(), error: 403, allowed: ALLOWED, nowMs: NOW }).action, 'review')
  assert.equal(reconcilePlan({ sub: playSub(), error: 401, allowed: ALLOWED, nowMs: NOW }).action, 'review')
  // Google has no record of a purchase whose term we granted is still running: a person looks.
  assert.equal(reconcilePlan({ sub: playSub(), error: 404, allowed: ALLOWED, nowMs: NOW }).action, 'review')
  assert.equal(reconcilePlan({ sub: playSub({ expiresAt: '2026-12-12T10:00:00.000Z' }), error: 410, allowed: ALLOWED, nowMs: NOW }).action, 'revoke')
})

test('a replaced token is a link to the live term, not a refund', () => {
  const plan = reconcilePlan({ sub: playSub(), data: google('SUBSCRIPTION_STATE_SUPERSEDED', '2026-12-20T10:00:00.000Z'), allowed: ALLOWED, nowMs: NOW })
  assert.equal(plan.action, 'superseded')
  assert.deepEqual(plan.changed, {})
})

test('only the fields that move are written', () => {
  assert.deepEqual(changedFields({ a: 'x', b: true }, { a: 'x', b: true, c: false }), { c: false })
  assert.deepEqual(changedFields({ a: 'x' }, { a: 'x' }), {})
  assert.deepEqual(changedFields({}, { a: '' }), {})
})

test('the pass runs behind CRON_SECRET, on the Google-backed records only, with a cap it reports', () => {
  const promo = read('api/promo.js')
  const start = promo.indexOf("if (action === 'play_reconcile')")
  const end = promo.indexOf("if (action === 'play_verify')")
  assert.ok(start > 0 && end > start, 'the reconcile branch must exist and sit before verification')
  const block = promo.slice(start, end)
  assert.match(block, /req\.headers\.authorization !== `Bearer \$\{cronSecret\}`/)
  assert.ok(start < promo.indexOf('const user = await verifyUserToken(req)'), 'no user token can reach it')
  assert.match(block, /fieldPath: 'playTokenId' \}, op: 'IS_NOT_NULL'/, 'only a subscription bought on Google is Google\'s to reconcile')
  assert.match(block, /slice\(0, RECONCILE_MAX_PER_RUN\)/, 'the per-run ceiling')
  assert.match(block, /skipped: Math\.max\(0, due\.length - work\.length\)/, 'the run says what it left for the next one')
  assert.match(block, /lastReconciledAt/, 'the rotation has to be readable, or it is silent')
  assert.match(block, /proAuditLogs\/play_reconcile_/, 'every change lands in the Pro audit trail')
  assert.match(block, /syncReconciledFamilies/, 'a term that ends early reaches the family, and one that grows does too')
  assert.match(block, /ARRAY_CONTAINS_ANY|familyTargets/, 'the family work is batched, not two subrequests per record')
  assert.match(block, /fetchPlaySubscription/, 'the term comes from Google, not from us')
  assert.equal(RECONCILE_MAX_PER_RUN, 10)
  // The Hobby plan allows 12 functions and api/ already has 12: the pass is an action, not a new file.
  const files = fs.readdirSync(new URL('../api/', import.meta.url)).filter(name => name.endsWith('.js'))
  assert.ok(files.length <= 12, `api/ has ${files.length} function files, the Hobby plan allows 12`)
})

test('a Worker cron is what schedules it, and it also fires the ack retry', () => {
  const toml = read('workers/play-reconcile/wrangler.toml')
  const worker = read('workers/play-reconcile/src/index.js')
  assert.match(toml, /crons = \["5 \* \* \* \*"\]/)
  assert.match(worker, /action: 'play_reconcile', mode: hour === 3 \? 'full' : 'due'/)
  assert.match(worker, /action: 'play_ack_retry'/)
  assert.match(worker, /Authorization: `Bearer \$\{secret\}`/)
  assert.match(worker, /CRON_SECRET is not set/)
})
