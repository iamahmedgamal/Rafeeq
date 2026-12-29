import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { ORIGIN, createDesk, explain } from '../src/shell/sections/tellmetoo/api.js'
import { appById, mayOpenApp, onlyApp } from '../src/shell/apps.js'
import { ago, change, csv, detail, openedIn, lines, merge, plusEnd, readPlace, urgentFirst, writePlace, noticeLink, version } from '../src/shell/sections/tellmetoo/words.js'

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
  const policy = fs.readFileSync(new URL('../public/_headers', import.meta.url), 'utf8').match(/connect-src ([^;]+)/)[1]
  assert.ok(policy.split(' ').includes(ORIGIN), `${ORIGIN} is missing from connect-src`)
})

test('searches and cursors are escaped, and empty ones are left out', async () => {
  const seen = []
  const desk = make({ fetcher: async (url, init) => { seen.push([init.method, url.replace('https://t.example/api/desk', ''), init.body]); return new Response('{}') } })
  await desk.users('a&b', '', undefined)
  await desk.decide(3, 'ban', true)
  await desk.deleteUser('id/1', 'mona')
  assert.deepEqual(seen, [['GET', '/users?q=a%26b', undefined], ['POST', '/reports/3', '{"decision":"ban","network":true}'], ['DELETE', '/users/id%2F1', '{"confirm":"mona"}']])
})

test('word lists drop blanks and repeats, and the log speaks Arabic', () => {
  assert.deepEqual(lines(' a \n\na\nb c'), ['a', 'b c'])
  assert.equal(detail('name, sending: off, new_thing'), 'الاسم، قفل الإرسال، new_thing')
})

test('more Plus is added after what is left, and a refused person can read their own account number', async () => {
  const day = 86400
  assert.equal(plusEnd(null, 30, 1000 * day * 1000), 1030 * day)
  assert.equal(plusEnd(990 * day, 30, 1000 * day * 1000), 1030 * day)
  assert.equal(plusEnd(1010 * day, 30, 1000 * day * 1000), 1040 * day)
  const token = `x.${Buffer.from('{"sub":"uid-1"}').toString('base64url')}.y`
  assert.equal(await make({ getToken: async () => token }).myId(), 'uid-1')
  assert.equal(await make({ getToken: async () => null }).myId(), '')
})

test('the address after # opens the same page and person again', () => {
  const known = ['home', 'people', 'log']
  for (const place of [{ page: 'people', id: '3f-2a', tab: 'devices', find: '' }, { page: 'people', id: '', tab: '', find: 'منى س' }, { page: 'people', id: '3f', tab: '', find: 'a?b/c' }, { page: 'log', id: '', tab: '', find: '' }])
    assert.deepEqual(readPlace(writePlace(place), known), place)
  for (const bad of ['', '#', '#nope', '#people/a b', '#people?%E0%A4%A']) assert.ok(known.includes(readPlace(bad, known).page))
})

test('TellMeToo’s mailbox opens TellMeToo and nothing else', () => {
  const staff = (email, emailVerified = true, role = null) => ({ role, perms: {}, user: { email, emailVerified } })
  const box = staff('TellMeToo.app@gmail.com')
  assert.equal(mayOpenApp(appById('tellmetoo'), box), true)
  for (const id of ['rafeeq', 'cvlineo', 'readvoxa', 'kaffini']) assert.equal(mayOpenApp(appById(id), box), false)
  assert.equal(onlyApp(box).id, 'tellmetoo')
  assert.equal(mayOpenApp(appById('tellmetoo'), staff('tellmetoo.app@gmail.com', false)), false)
  assert.equal(mayOpenApp(appById('tellmetoo'), staff('x@example.com')), false)
  assert.equal(onlyApp(staff('x@example.com', true, 'owner')), null)
})

test('a comparison needs something to compare with, and phones are grouped by the app that opened the link', () => {
  assert.equal(change(5, 0), null)
  assert.deepEqual(change(15, 10), { percent: 50, way: 'up' })
  assert.deepEqual(change(5, 10), { percent: -50, way: 'down' })
  assert.deepEqual(openedIn([{ device: 'iPhone, Instagram', n: 2 }, { device: 'Android, Instagram', n: 3 }, { device: 'Android, Chrome', n: 1 }, { device: '', n: 9 }]).map(row => row.n), [9, 5, 1])
  assert.equal(csv([['messages', 'رسايل']], [{ day: '2026-12-29', messages: 4 }]), '\ufeffاليوم,رسايل\r\n2026-12-29,4')
  assert.equal(detail('likes: off, maxMessage: 300, -1'), 'قفل اللايكات، أطول رسالة بقى 300، اتخفى')
})

test('a notification can only lead somewhere inside the app', () => {
  assert.equal(noticeLink(''), null)
  assert.equal(noticeLink('/explore'), '/explore')
  for (const typed of ['mona.s', '/mona.s', '@Mona.S', 'https://tellmetoo.pages.dev/mona.s?x=1']) assert.equal(noticeLink('page', typed), '/mona.s', typed)
  for (const typed of ['120', 'a/120', 'https://tellmetoo.pages.dev/a/120/']) assert.equal(noticeLink('answer', typed), '/a/120', typed)
  for (const typed of ['', 'https://evil.example/x', 'م']) assert.equal(noticeLink('page', typed), undefined, typed)
  assert.equal(noticeLink('answer', 'mona.s'), undefined)
  assert.equal(version('3 1.2'), '1.2 (3)')
})
