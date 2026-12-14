// Two ways to reach the console that used to end in a read-only screen with no explanation: the older panel host
// rafeeq-panel.pages.dev, and the '#admin' hash on the public site. The panel host writes; the public site gets a
// signpost that names where the console lives, because a bookmarked '#admin' should never open a console that refuses
// every button.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { writesAllowed, PRODUCTION_HOSTS } from '../src/previewReadonly.js'
import { adminGate, PANEL_OFFICIAL_ORIGIN } from '../src/utils/panelHosts.js'

const root = readFileSync(new URL('../src/RafeeqRoot.jsx', import.meta.url), 'utf8')

test('both panel hosts write, and a branch preview of either does not', () => {
  assert.ok(PRODUCTION_HOSTS.includes('ijimmy.pages.dev'))
  assert.ok(PRODUCTION_HOSTS.includes('rafeeq-panel.pages.dev'), 'the older panel host serves the console at its root')
  for (const host of PRODUCTION_HOSTS) assert.equal(writesAllowed({ host }), true, host)
  assert.equal(writesAllowed({ host: 'rafeeq-panel.pages.dev' }), true)
  assert.equal(writesAllowed({ host: 'abc123.rafeeq-panel.pages.dev' }), false)
  assert.equal(writesAllowed({ host: 'abc123.ijimmy.pages.dev' }), false)
  assert.equal(writesAllowed({ host: 'rafeeq-eg.pages.dev' }), false)
})

test('the console opens on a panel host, and on a local build with #admin', () => {
  assert.equal(adminGate({ hostname: 'ijimmy.pages.dev' }), 'console')
  assert.equal(adminGate({ hostname: 'rafeeq-panel.pages.dev' }), 'console')
  assert.equal(adminGate({ hash: '#admin', hostname: 'localhost', localHost: true }), 'console')
  assert.equal(adminGate({ hostname: 'rafeeq-eg.pages.dev' }), 'app')
  assert.equal(adminGate({ hostname: 'rafeeq-eg.pages.dev', adminPreview: true }), 'app')
})

test('#admin on the public site is a signpost, never a console', () => {
  assert.equal(adminGate({ hash: '#admin', hostname: 'rafeeq-eg.pages.dev' }), 'wrong-host')
  assert.equal(adminGate({ hash: '#admin', hostname: 'staging.example.com' }), 'wrong-host')
  // The page that answers it names the panel and links to it, instead of rendering the console or a blank page.
  assert.match(root, /if \(gate === 'wrong-host'\) return <AdminWrongHost\/>/, 'the branch that answers it')
  assert.match(root, /لوحة التحكم مش من هنا/, 'the signpost says what happened')
  assert.match(root, /href=\{PANEL_OFFICIAL_ORIGIN\}/, 'and links to the panel')
  assert.equal(PANEL_OFFICIAL_ORIGIN, 'https://ijimmy.pages.dev')
})

test('a play build opens no console at all, whatever the hash says', () => {
  assert.equal(adminGate({ hash: '#admin', hostname: 'ijimmy.pages.dev', playBuild: true }), 'app')
})

test('the signpost answers before the landing-only build decides what to render', () => {
  // The public site is built with VITE_LANDING_ONLY=1, so a check placed after that return never runs there - and that
  // is exactly the host whose '#admin' a bookmark would hit.
  const gate = root.indexOf("if (gate === 'wrong-host')")
  const landing = root.indexOf('if (LANDING_ONLY) return <Landing')
  assert.ok(gate > 0 && landing > 0)
  assert.ok(gate < landing, 'the signpost has to come before the landing-only return')
})
