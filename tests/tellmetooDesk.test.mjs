import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ORIGIN, createDesk, explain } from '../src/shell/sections/tellmetoo/api.js'
import { ago, merge, urgentFirst } from '../src/shell/sections/tellmetoo/words.js'

const reply = (status, data) => async () => new Response(JSON.stringify(data), { status })
const make = over => createDesk({ origin: 'https://t.example', getToken: async () => 'tok', ...over })

test('a call carries the sign-in and no cookies', async () => {
  let seen
  await make({ fetcher: async (url, init) => { seen = { url, init }; return new Response('{"ok":true}') } }).decide(7, 'ban')
  assert.equal(seen.url, 'https://t.example/api/desk/reports/7')
  assert.equal(seen.init.headers.Authorization, 'Bearer tok')
  assert.equal(seen.init.credentials, 'omit')
  assert.equal(seen.init.body, '{"decision":"ban"}')
})

test('a preview reads but never decides', async () => {
  let calls = 0
  const desk = make({ readOnly: true, fetcher: async () => { calls++; return new Response('{}') } })
  await assert.rejects(desk.decide(1, 'ban'), { code: 'read_only' })
  assert.equal(calls, 0)
  await desk.summary()
  assert.equal(calls, 1)
})

test('each failure keeps its own reason', async () => {
  await assert.rejects(make({ fetcher: reply(403, { error: 'not_staff' }) }).summary(), { code: 'not_staff' })
  await assert.rejects(make({ fetcher: async () => { throw new TypeError('x') } }).summary(), { code: 'offline' })
  await assert.rejects(make({ fetcher: async () => new Response('<html>', { status: 502 }) }).summary(), { code: 'try_later' })
  await assert.rejects(make({ getToken: async () => null }).summary(), { code: 'sign_in' })
  assert.notEqual(explain({ code: 'not_staff' }), explain({ code: 'whatever' }))
})

test('a child at risk is read first and the rest keep their order', () => {
  const order = urgentFirst([{ id: 1, reason: 'spam' }, { id: 2, reason: 'threat' }, { id: 3, reason: 'minor' }]).map(r => r.id)
  assert.deepEqual(order, [3, 1, 2])
  assert.deepEqual(merge([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 9 }]).map(r => r.id), [1, 2, 9])
  assert.equal(ago(1000, 1000 * 1000), 'دلوقتي')
})

test('once the server has an address, the browser is allowed to call it', () => {
  if (!ORIGIN) return
  const policy = fs.readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').match(/connect-src ([^;]+)/)[1]
  assert.ok(policy.split(' ').includes(ORIGIN), `${ORIGIN} is missing from connect-src`)
})
