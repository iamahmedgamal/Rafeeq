// 30 Dec 2026 (Ahmed): the root is the page of all the apps, and Rafeeq is one of them at /rafeeq.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SHELL_APPS, appForPath, openApps } from '../src/shell/apps.js'
import { counted, since } from '../src/shell/ui/words.js'
import { lastWork } from '../src/shell/ui/lastWork.js'
import { waitingIn } from '../src/shell/sections/tellmetoo/glance.js'
import { onRequest } from '../functions/_middleware.js'

const visit = (url) => onRequest({
  request: new Request(url),
  next: async () => new Response('next'),
  env: { ASSETS: { fetch: async asked => new Response(String(asked).endsWith('/404.html') ? 'missing' : 'shell', { headers: { 'content-type': 'text/plain' } }) } },
})

test('the root belongs to all the apps and every app has its own address', () => {
  assert.equal(appForPath('/'), null)
  assert.equal(appForPath('/nothing-here'), null)
  for (const app of SHELL_APPS) assert.equal(appForPath(`${app.path}/`).id, app.id)
  assert.equal(new Set(SHELL_APPS.map(app => app.path)).size, SHELL_APPS.length)
})

test('every app address answers on the dashboard and stays a 404 on the public site', async () => {
  for (const app of SHELL_APPS) {
    assert.equal(await (await visit(`https://ijimmy.pages.dev${app.path}`)).text(), 'shell', app.path)
    assert.equal((await visit(`https://rafeeq-eg.pages.dev${app.path}`)).status, 404, app.path)
  }
})

test('the old /admin goes to Rafeeq on the dashboard and to #admin elsewhere', async () => {
  assert.equal((await visit('https://ijimmy.pages.dev/admin')).headers.get('location'), 'https://ijimmy.pages.dev/rafeeq')
  assert.equal((await visit('https://rafeeq-eg.pages.dev/admin')).headers.get('location'), 'https://rafeeq-eg.pages.dev/#admin')
})

test('a person sees only the apps they may open', () => {
  const user = { email: 'someone@example.com', emailVerified: true }
  assert.deepEqual(openApps({ user, role: 'owner', perms: {} }).map(app => app.id), SHELL_APPS.map(app => app.id))
  assert.deepEqual(openApps({ user, role: 'moderator', perms: {} }).map(app => app.id), ['rafeeq'])
  assert.deepEqual(openApps({ user, role: 'moderator', perms: { 'app:kaffini': true } }).map(app => app.id), ['rafeeq', 'kaffini'])
  assert.deepEqual(openApps({ user, role: null, perms: {} }), [])
})

test('counts read the way they are spoken', () => {
  const forms = ['بلاغ واحد', 'بلاغين', 'بلاغات', 'بلاغ']
  assert.deepEqual([1, 2, 3, 10, 11, 100, 103].map(n => counted(n, forms)), ['بلاغ واحد', 'بلاغين', '3 بلاغات', '10 بلاغات', '11 بلاغ', '100 بلاغ', '103 بلاغات'])
  const now = Date.parse('2026-12-30T12:00:00Z')
  assert.match(since(now - 3 * 864e5, now), /3 أيام/)
  assert.equal(since(NaN, now), '')
})

test('TellMeToo asks for a decision only where there is one, a child at risk first', () => {
  const rows = waitingIn({ reports: { open: 3, minor: 1 }, held: { open: 0 }, support: { open: 2 }, crashes: { open: 5 } })
  assert.deepEqual(rows.map(row => [row.n, row.go.hash, Boolean(row.urgent)]), [[1, 'reports', true], [2, 'reports', false], [2, 'support', false], [5, 'crashes', false]])
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length)
  assert.deepEqual(waitingIn({ reports: { open: 3, minor: 1 }, crashes: { open: 5 } }, right => right === 'app').map(row => row.go.hash), ['crashes'])
})

test('the last work date is GitHub’s own, and a refusal is not a date', async () => {
  const at = await lastWork('a/b', { fetcher: async () => Response.json([{ commit: { committer: { date: '2026-12-29T01:17:22Z' } } }]) })
  assert.equal(at, Date.parse('2026-12-29T01:17:22Z'))
  await assert.rejects(lastWork('a/c', { fetcher: async () => new Response('', { status: 403 }) }))
})

test('one day and night switch: the console and TellMeToo read the shell’s', () => {
  const read = path => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8')
  assert.match(read('Admin.jsx'), /watchLook\(setAdminDark\)/)
  assert.match(read('shell/sections/tellmetoo/Section.jsx'), /useLook\(\)/)
  assert.doesNotMatch(read('shell/sections/tellmetoo/Section.jsx'), /localStorage/)
})
