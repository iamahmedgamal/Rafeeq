// 2026-12-20: the dashboard kept rendering the previous bundle after a deploy. build-info.json named
// assets/index-BsM1hFSI.js while the tab was running assets/index-CCAMNAc_.js, and a cache-busting query did not help -
// the service worker answered the navigation from its own cache. The fix is not a better cache policy: the dashboard is
// an internal tool, offline is not a feature there, and the only thing that matters is that the page in front of the
// person is the build that is deployed. So the panel never registers a worker, and a browser that already has one is
// cleaned up on load and reloaded once (Ahmed, 20 Dec 2026). A deploy gate compares the shell the edge serves with the
// build the site claims, by name.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compareShell } from '../scripts/check-panel-shell.mjs'

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8')
const main = read('src/main.jsx')

test('the panel host never registers a service worker', () => {
  const register = main.split('\n').find(line => line.includes("serviceWorker.register('/sw.js')"))
  assert.ok(register, 'main.jsx no longer registers /sw.js at all - update this test with the new arrangement')
  assert.match(register, /!onPanelHost/, 'registration is no longer excluded on a panel host')
  assert.match(main, /isPanelHost\(window\.location\.hostname\)/, 'main.jsx does not ask whether this is a panel host')
})

test('a browser that already has a worker is cleaned up and reloaded once', () => {
  const block = main.slice(main.indexOf('if(onPanelHost&&'), main.indexOf("serviceWorker.register('/sw.js')"))
  assert.match(block, /getRegistrations\(\)/, 'the panel does not remove existing registrations')
  assert.match(block, /\.unregister\(\)/, 'the panel does not unregister the existing worker')
  assert.match(block, /startsWith\('rafeeq-'\)/, 'the panel does not clear the rafeeq caches')
  assert.match(block, /location\.reload\(\)/, 'nothing reloads the page, so the old bundle stays on screen')
  // The reload has to be guarded, or the tab loops on every load.
  assert.match(block, /rfq_panel_sw_cleared/, 'the reload is not guarded, so a controlled tab would reload forever')
})

test('the panel hostnames are the two the dashboard is served from', () => {
  const hosts = read('src/utils/panelHosts.js')
  assert.match(hosts, /PANEL_HOST_NAMES = \['rafeeq-panel', 'ijimmy'\]/)
})

test('the shell check fails on a shell naming another bundle, and says both names', () => {
  const html = '<script type="module" crossorigin src="/assets/index-OLD.js"></script>'
  const { ok, named, wanted } = compareShell(html, 'assets/index-NEW.js')
  assert.equal(ok, false)
  assert.deepEqual(named, ['assets/index-OLD.js'])
  assert.equal(wanted, 'assets/index-NEW.js')
})

test('the shell check passes only on the exact published bundle', () => {
  const html = '<script type="module" crossorigin src="/assets/index-NEW.js"></script>'
  assert.equal(compareShell(html, 'assets/index-NEW.js').ok, true)
  assert.equal(compareShell(html, '/assets/index-NEW.js').ok, true)
  // No bundle named, or more than one, is a failure: the check has to know which file the browser will run.
  assert.equal(compareShell('<html></html>', 'assets/index-NEW.js').ok, false)
  assert.equal(
    compareShell('<script src="/assets/index-A.js"></script><script src="/assets/index-B.js"></script>', 'assets/index-A.js').ok,
    false
  )
  assert.equal(compareShell(html, '').ok, false, 'an empty published name must not pass')
})

test('check-deploy runs the shell comparison against the build it just verified', () => {
  const deploy = read('scripts/check-deploy.mjs')
  assert.match(deploy, /import \{compareShell\} from '\.\/check-panel-shell\.mjs'/)
  assert.match(deploy, /shell main asset/, 'check-deploy does not compare the shell with build-info')
})
