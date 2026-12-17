// A card read that never settles used to sit on «جاري التحميل» forever, and the reader could not tell a slow read
// from a dead one. Every server read behind a dashboard card now either runs under withDeadline or through
// readAdminSource, which carries its own timeout. This holds the two cards that were missing a deadline, and the
// two that already had one, so a later edit cannot quietly drop either.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { FAMILY_DEADLINE_MS, withDeadline } from '../src/admin/queueState.js'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')

test('a read that answers in time comes back as itself', async () => {
  assert.equal(await withDeadline(Promise.resolve('rows'), 50), 'rows')
})

test('a read that never settles comes back marked as timed out', async () => {
  const out = await withDeadline(new Promise(() => {}), 20)
  assert.equal(out.timedOut, true)
  assert.equal(out.state, 'timeout')
  assert.ok(FAMILY_DEADLINE_MS >= 10000, 'the shared deadline is short enough to give up on a hung read')
})

test('the audit log read gives up instead of loading forever', () => {
  const src = read('src/AdminHealth.jsx')
  assert.match(src, /import \{ withDeadline \} from '\.\/admin\/queueState'/)
  assert.match(src, /const snap=await withDeadline\(getDocsFromServer\(query\(collection\(db,'auditLog'\)/,
    'the audit log read is not under withDeadline')
  assert.match(src, /if\(snap\?\.timedOut\)throw new Error\('timeout'\)/,
    'a timed-out audit log read is not turned into a failure')
  // And the failure has to land on the card's error state, with the retry sentence the reader needs.
  assert.match(src, /catch\{if\(revision!==logRevision\.current\)return;setLogError\(at\('[^']*'\)\);setLogState\('error'\)\}/,
    'a failed audit log read does not reach the error state')
})

test('the base services read gives up instead of loading forever', () => {
  const src = read('src/AdminPrices.jsx')
  assert.match(src, /import \{ withDeadline \} from '\.\/admin\/queueState'/)
  assert.match(src, /const snap=await withDeadline\(getDocsFromServer\(collection\(db,'services'\)\)\)/,
    'the services read is not under withDeadline')
  assert.match(src, /if\(snap\?\.timedOut\)throw new Error\('timeout'\)/,
    'a timed-out services read is not turned into a failure')
  assert.match(src, /catch\{setLoadState\('error'\)\}/, 'a failed services read does not reach the error state')
})

test('the cards that already carried a deadline still carry it', () => {
  const community = read('src/AdminCommunity.jsx')
  assert.match(community, /Promise\.race\(\[Promise\.all\(/, 'the community read lost its race')
  assert.match(community, /Community read timeout'\)\),15000\)/, 'the community read lost its 15s deadline')

  const sourceStatus = read('src/admin/sourceStatus.js')
  assert.match(sourceStatus, /export async function readAdminSource\(read, timeout = 12000\)/,
    'readAdminSource lost its default timeout, so every card on it hangs again')
})
