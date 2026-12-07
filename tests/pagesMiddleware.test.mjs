import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync('functions/_middleware.js', 'utf8')
test('every generated public page route is allowed by the Pages middleware (no valid route returns 404)', () => {
  const listed = new Set([...src.matchAll(/^\s*"([^"]+)",$/gm)].map(m => m[1]))
  const services = fs.readdirSync('public/services', { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(`public/services/${d.name}/index.html`)).map(d => d.name)
  assert.ok(services.length > 0)
  for (const id of services) assert.ok(listed.has(id), 'missing service page in middleware: ' + id)
  for (const top of ['about', 'help', 'schools', 'services', 'transit']) if (fs.existsSync(`public/${top}/index.html`)) assert.ok(listed.has('/' + top), 'missing /' + top)
  for (const page of ['/privacy', '/privacy-play', '/privacy-play-en', '/delete-account', '/delete-account-play', '/official-sources-play', '/licences']) assert.ok(listed.has(page), page)
})
test('version.json is never intercepted: the static manifest keeps serving', () => {
  assert.ok(!src.includes('android_release') && !src.includes('/version.json'))
})

import { REMOVED_SERVICES } from '../src/data/servicesRemoved.js'

// 118 pages left the catalogue: 86 were folded into a curated service and keep their old address, 19 carried
// nothing of their own and send a reader to the services index, and 13 were portal tools that were never services
// and must stay a 404. The map is not allowed to drift from the record of what was removed, in either direction,
// so this reads servicesRemoved.js rather than a hand-kept list.
test('a merged page redirects to the service that carries it, a page with nothing to merge goes to the index, and a portal tool still 404s', () => {
  const map = new Map([...src.matchAll(/^\s*\["([^"]+)", "([^"]+)"\],$/gm)].map(m => [m[1], m[2]]))
  const merged = REMOVED_SERVICES.filter(r => r.mergedInto)
  const redirected = REMOVED_SERVICES.filter(r => !r.mergedInto && r.redirectTo)
  const empty = REMOVED_SERVICES.filter(r => !r.mergedInto && !r.redirectTo)
  const byId = new Map(REMOVED_SERVICES.map(r => [r.id, r]))
  assert.equal(map.size, merged.length + redirected.length, 'the redirect map and servicesRemoved.js disagree on how many pages redirect')
  for (const [id, target] of map) {
    const row = byId.get(id)
    assert.ok(row, 'a redirect for a page that was never removed: ' + id)
    assert.equal(target, row.mergedInto || row.redirectTo, 'redirect target disagrees with the removal record: ' + id)
  }
  for (const row of merged) assert.equal(map.get(row.id), row.mergedInto, 'a merged page has no redirect: ' + row.id)
  for (const row of redirected) assert.equal(map.get(row.id), row.redirectTo, 'a page that merged nothing has no redirect: ' + row.id)
  for (const row of empty) assert.ok(!map.has(row.id), 'a portal tool that was never a service must 404, not redirect: ' + row.id)
  const listed = new Set([...src.matchAll(/^\s*"([^"]+)",$/gm)].map(m => m[1]))
  for (const parent of map.values()) assert.ok(listed.has(parent), 'redirect target is not a served page: ' + parent)
  for (const id of map.keys()) assert.ok(!listed.has(id), 'a redirected id is still listed as a page: ' + id)
})
