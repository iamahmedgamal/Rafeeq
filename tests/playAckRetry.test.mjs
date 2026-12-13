import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { splitPlayPurchases, isTestPlayPurchase } from '../src/admin/playPurchaseFilter.js'

const read = path => fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const promo = read('api/promo.js')
const notify = read('api/notify.js')
const ack = promo.slice(promo.indexOf("if (action === 'play_ack_retry')"))

test('the tickets scope is "not closed", so a status added tomorrow still counts', () => {
  assert.match(notify, /status !== 'closed'/)
  // An allow-list of today's three statuses would quietly stop support answering a fourth one.
  assert.doesNotMatch(notify, /\['open', *'answered', *'in_progress'\]\.includes\(/)
})

test('the retry job answers to CRON_SECRET and to nobody else', () => {
  assert.ok(ack.length > 0, 'the play_ack_retry branch must exist')
  assert.match(ack, /if \(!cronSecret \|\| req\.headers\.authorization !== `Bearer \$\{cronSecret\}`\) return res\.status\(401\)/)
  // It runs before the first verifyUserToken, so no user token can reach it.
  assert.ok(promo.indexOf("if (action === 'play_ack_retry')") < promo.indexOf('const user = await verifyUserToken(req)'))
})

test('it reads the subscriptions that are waiting, not every subscription', () => {
  assert.match(ack, /fieldPath: 'ackPending'/)
  assert.match(ack, /booleanValue: true/)
})

test('a refund is the only thing that takes the term away, and Google has to say so first', () => {
  const askGoogle = ack.indexOf('fetchPlaySubscription(token, playAccess)')
  const noAnswer = ack.indexOf('if (got.error)')
  const stillLive = ack.indexOf('if (ent.ok) { kept++; continue }')
  const revoke = ack.indexOf('const term = termAfterRevoke(sub, nowMs)')
  const superseded = ack.indexOf('isSupersededPurchase(got.data, ent)')
  assert.ok(askGoogle > 0 && noAnswer > askGoogle, 'Google is asked before anything is decided')
  assert.ok(superseded > stillLive, 'a replaced token is settled before a refund is decided')
  assert.ok(stillLive > noAnswer, 'a live purchase keeps its term')
  assert.ok(revoke > superseded, 'the revoke comes after both checks')
  // Silence is not a refund: the record says a person has to look, and the term stays.
  assert.match(ack.slice(noAnswer, stillLive), /needsOwnerReview: true/)
  assert.doesNotMatch(ack.slice(noAnswer, stillLive), /termAfterRevoke/)
  // A token Google replaced is an upgrade: the record is marked and the term is never pulled.
  const replaced = ack.slice(superseded, ack.indexOf('revoked++', superseded))
  assert.match(replaced, /kept\+\+/)
  assert.match(ack.slice(revoke), /proAuditLogs/)
  assert.match(ack, /THREE_DAYS = 3 \* 864e5/)
})

test('a record with no token to retry with reaches the owner instead of counting as kept forever', () => {
  const noToken = ack.indexOf('if (!token) {')
  assert.ok(noToken > 0)
  const block = ack.slice(noToken, ack.indexOf('const ok = await acknowledgePlaySubscription', noToken))
  assert.match(block, /needsOwnerReview\+\+/)
})

test('the purchase record keeps what the retry needs to talk to Google', () => {
  assert.match(promo, /test: Boolean\(ent\.test\), purchaseToken/)
  assert.match(promo, /playTokenId: toFsValue\(tokId\)/)
  assert.match(promo, /ackPending: toFsValue\(Boolean\(ent\.needsAck\)\)/)
  // A failed ack is written down: a field nothing records is a subscription nobody retries.
  assert.match(promo, /ackPending: true, ackFailedAt: nowIso/)
})

test('the retry is scheduled by the thing that actually runs, not by a file GitHub ignores', () => {
  // This test used to assert that ci/play-ack-retry.yml exists and carries an hourly cron. GitHub only registers
  // .github/workflows, so that file never fired and the suite went green over a job that had never run. What has to
  // exist is the scheduler that runs: the Worker cron, which calls both actions.
  assert.equal(fs.existsSync(new URL('../.github/workflows/play-ack-retry.yml', import.meta.url)), false)
  const worker = read('workers/play-reconcile/src/index.js')
  const toml = read('workers/play-reconcile/wrangler.toml')
  assert.match(toml, /crons = \["5 \* \* \* \*"\]/, 'a Worker cron is the schedule')
  assert.match(worker, /action: 'play_ack_retry'/, 'the worker fires the retry')
  assert.match(worker, /CRON_SECRET/, 'and it carries the secret the endpoint wants')
  assert.match(worker, /if \(!secret\)/, 'a missing secret is loud, not a quiet no-op')
  // The endpoint itself still has to answer to the secret and to nobody else.
  assert.match(promo, /if \(action === 'play_ack_retry'\)/)
})

test('a test purchase is kept out of the money rows and stays visible', () => {
  const { all, test: testRows, live } = splitPlayPurchases([
    { uid: 'a', playTest: true }, { uid: 'b', playTest: false }, { uid: 'c' }, { uid: 'd', test: true },
  ])
  assert.equal(all.length, 4)
  assert.deepEqual(testRows.map(r => r.uid), ['a', 'd'])
  assert.deepEqual(live.map(r => r.uid), ['b', 'c'])
  assert.equal(isTestPlayPurchase({ playTest: 'true' }), false, 'only a real true counts as a test purchase')
  assert.equal(splitPlayPurchases(null).all.length, 0)
  const screen = read('src/AdminPromos.jsx')
  assert.match(screen, /<PlayPurchasesSection \/>/)
  assert.match(read('src/admin/PlayPurchasesSection.jsx'), /إخفاء مشتريات الاختبار/)
})

test('an unconfigured server answers a failure, not a quiet success', () => {
  assert.match(notify, /res\.status\(503\)\.json\(\{ ok: false, sent: 0, reason: 'service_account_missing'/)
  assert.doesNotMatch(notify, /if \(!sa\) return res\.status\(200\)/)
  assert.match(promo, /!user\.emailVerified/)
})
