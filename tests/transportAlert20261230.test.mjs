// The owner hears about a day that did not publish, once per stage, and about nothing else.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { alertFor, sendAlert } from '../scripts/transport-alert.mjs'

const index = (buses, trains) => {
  const side = days => ({ dates: days, sets: Object.fromEntries(days.map(d => [d, { rows: 5, total: 5 }])) })
  return { buses: side(buses), trains: side(trains), meta: {} }
}
const A = '2026-12-30'; const B = '2026-12-31'
const at = hour => new Date(`2026-12-30T${String(hour - 2).padStart(2, '0')}:10:00Z`) // Cairo is UTC+2 in December

test('two whole days say nothing at any hour', () => {
  for (const h of [2, 8, 12, 18, 23]) assert.equal(alertFor(index([A, B], [A, B]), { now: at(h) }), null)
})
test('tomorrow missing is said in the evening, not at noon, and waits for a read that is running', () => {
  const i = index([A], [A, B])
  assert.equal(alertFor(i, { now: at(12) }), null)
  assert.equal(alertFor(i, { now: at(19), reading: true }), null)
  const a = alertFor(i, { now: at(19) })
  assert.equal(a.id, `transport_missing_${B}_eve`)
  assert.match(a.title, /الأتوبيسات بتاعة بكرة/)
})
test('today missing is said from the morning, and goes before tomorrow', () => {
  const i = index([], [B])
  assert.equal(alertFor(i, { now: at(6) }), null)
  const a = alertFor(i, { now: at(9), reading: true })
  assert.equal(a.id, `transport_missing_${A}_today`)
  assert.match(a.title, /القطارات والأتوبيسات بتاعة النهارده/)
})
test('a day that could not have trains is not a gap, and an unreadable index is not an alert', () => {
  const i = index([A, B], [B]); i.meta.trainReads = { [A]: { state: 'notApplicable' } }
  assert.equal(alertFor(i, { now: at(9) }), null)
  assert.equal(alertFor(null, { now: at(9) }), null)
})

const json = (body, status = 200) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body) })
const world = ({ exists = false, token = 'tok' } = {}) => {
  const calls = []
  return { calls, fetcher: async (url, init = {}) => {
    calls.push({ url, body: init.body ? JSON.parse(init.body) : null })
    if (url.endsWith(':runQuery')) return json([{ document: { name: 'x/users/u1', fields: {} } }])
    if (url.endsWith(':commit')) return exists ? json({ error: { status: 'ALREADY_EXISTS' } }, 409) : json({})
    if (url.includes('/fcmTokens/')) return token ? json({ name: 'x', fields: { token: { stringValue: token } } }) : json({}, 404)
    return json({})
  } }
}
const send = w => sendAlert({ id: 'i', title: 't', body: 'b' }, { sa: { project_id: 'p' }, email: 'o', fetcher: w.fetcher, accessToken: async () => 'a' })

test('the first run writes the message once and pushes it to that one account', async () => {
  const w = world()
  assert.deepEqual(await send(w), { sent: true, pushed: 1 })
  const write = w.calls.find(c => c.url.endsWith(':commit')).body.writes[0]
  assert.deepEqual(write.currentDocument, { exists: false })
  assert.deepEqual(write.update.fields.toUids.arrayValue.values, [{ stringValue: 'u1' }])
  assert.equal(w.calls.filter(c => c.url.includes('messages:send')).length, 1)
})
test('the second run finds the message there and pushes nothing', async () => {
  const w = world({ exists: true })
  assert.deepEqual(await send(w), { sent: false, reason: 'already told' })
  assert.equal(w.calls.filter(c => c.url.includes('messages:send')).length, 0)
})
test('both workflows ask it, and neither can be turned red by it', () => {
  for (const name of ['transport-daily', 'transport-clock']) {
    const yml = readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8')
    const step = yml.slice(yml.indexOf('name: Tell the owner when')).split('\n      - name:')[0]
    assert.match(step, /continue-on-error: true/)
    assert.match(step, /transport-alert\.mjs --index/)
  }
})
