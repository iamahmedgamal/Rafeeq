import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const src = fs.readFileSync('functions/_middleware.js', 'utf8')
test('every generated public page route is allowed by the Pages middleware (no valid route returns 404)', () => {
  const listed = new Set([...src.matchAll(/^\s*"([^"]+)",$/gm)].map(m => m[1]))
  const services = fs.readdirSync('public/services', { withFileTypes: true }).filter(d => d.isDirectory() && fs.existsSync(`public/services/${d.name}/index.html`)).map(d => d.name)
  assert.ok(services.length > 0)
  for (const id of services) assert.ok(listed.has(id), 'missing service page in middleware: ' + id)
  for (const top of ['about', 'help', 'schools', 'services', 'support', 'transit']) if (fs.existsSync(`public/${top}/index.html`)) assert.ok(listed.has('/' + top), 'missing /' + top)
  for (const page of ['/privacy', '/privacy-play', '/privacy-play-en', '/delete-account', '/delete-account-play', '/official-sources-play', '/licences']) assert.ok(listed.has(page), page)
})
// 8 Dec: the schools pages are generated per governorate by scripts/gen-seo.mjs. A page that exists in public/
// and is not listed above answers 404 to a reader who followed the index link, so the files and the list are
// checked against each other in both directions.
test('every generated governorate page is served, and no route points at a page that is not there', () => {
  const listed = new Set([...src.matchAll(/^\s*"([^"]+)",$/gm)].map(m => m[1]))
  const dirs = fs.readdirSync('public/schools', { withFileTypes: true })
    .filter(d => d.isDirectory() && fs.existsSync(`public/schools/${d.name}/index.html`))
    .map(d => d.name)
  assert.ok(dirs.length > 0, 'no governorate pages were generated')
  for (const slug of dirs) assert.ok(listed.has('/schools/' + slug), 'missing governorate page in middleware: ' + slug)
  for (const route of listed) {
    if (!route.startsWith('/schools/')) continue
    const slug = route.slice('/schools/'.length)
    assert.ok(dirs.includes(slug), 'middleware serves a governorate page that was never generated: ' + slug)
  }
})
test('version.json is never intercepted: the static manifest keeps serving', () => {
  assert.ok(!src.includes('android_release') && !src.includes('/version.json'))
})

import { REMOVED_SERVICES } from '../src/data/servicesRemoved.js'

// 118 pages left the catalogue: 86 were folded into a curated service and keep their old address, and 32 send a
// reader to the services index - 19 that carried nothing of their own, and 13 portal tools that were never
// services. The 13 used to 404; they now go to the index for the same reason as the 19, because a bookmarked tool
// is still a person following a link and a dead end is the worse answer. The map is not allowed to drift from the
// record of what was removed, in either direction, so this reads servicesRemoved.js rather than a hand-kept list.
test('a merged page redirects to the service that carries it, and every page that merged nothing goes to the services index', () => {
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
  assert.equal(empty.length, 0, 'a removed record with nothing to merge must still say where a reader goes: ' + empty.map(r => r.id).join(', '))
  const listed = new Set([...src.matchAll(/^\s*"([^"]+)",$/gm)].map(m => m[1]))
  for (const parent of map.values()) assert.ok(listed.has(parent), 'redirect target is not a served page: ' + parent)
  for (const id of map.keys()) assert.ok(!listed.has(id), 'a redirected id is still listed as a page: ' + id)
})

// /download is the address that was printed and forwarded; the page itself is /install. A 404 there is a dead end
// for a link we cannot go back and edit, so every shape of it redirects, and the page it lands on is a served page.
test('the old install addresses redirect to the install page instead of 404ing', async () => {
  const { onRequest } = await import('../functions/_middleware.js')
  for (const path of ['/download', '/download/', '/downloads', '/apk', '/install-apk', '/APK']) {
    const request = new Request('https://rafeeq-eg.pages.dev' + path)
    const response = await onRequest({ request, next: async () => new Response('next'), env: { ASSETS: { fetch: async () => new Response('asset') } } })
    assert.equal(response.status, 301, path + ' did not redirect')
    assert.equal(new URL(response.headers.get('location')).pathname, '/install', path + ' redirected to the wrong page')
  }
  const kept = await onRequest({ request: new Request('https://rafeeq-eg.pages.dev/install'), next: async () => new Response('page'), env: { ASSETS: { fetch: async () => new Response('asset') } } })
  assert.equal(await kept.text(), 'page', 'the install page itself must still be served, not redirected')
})

// 12 Dec 2026: the deletion page is pasted into a store console as a bare URL, and a reviewer opens it from a cold
// browser. Measured on the live site: it answered `public, max-age=0, must-revalidate` and the `_headers` file that was
// supposed to cover it never applied, because these routes are answered through this middleware. So the middleware is
// what has to say no-store, and the list has to name every policy page a stranger can land on.
test('the policy pages are answered with no-store, from the middleware that actually serves them', async () => {
  const { onRequest } = await import('../functions/_middleware.js')
  const watched = ['/privacy', '/privacy-play', '/privacy-play-en', '/delete-account', '/delete-account-play']
  const ctx = path => ({ request: new Request('https://rafeeq-eg.pages.dev' + path), next: async () => new Response('<html><body>ok</body></html>', { headers: { 'content-type': 'text/html' } }) })
  for (const path of watched) {
    const response = await onRequest(ctx(path))
    assert.equal(response.headers.get('cache-control'), 'no-store, max-age=0', path)
  }
  // A page outside the list keeps whatever the asset layer sent, so this is not a blanket no-store.
  const other = await onRequest(ctx('/help'))
  assert.notEqual(other.headers.get('cache-control'), 'no-store, max-age=0')
})

test('browsable pages redirect permanently to the download page (Ahmed 2026-12-15)', () => {
  // 18 Dec: Muse's audit merged the two guide rules into one regex with a language ternary,
  // so the literal "new URL('/install', url)" is gone while both targets remain. Read the block.
  const browseAt = src.indexOf('const browsable =')
  const browseBlock = src.slice(browseAt, browseAt + 320)
  assert.match(browseBlock, /services\|schools\|transit/)
  assert.match(browseBlock, /browsable\[1\] \? '\/en\/install' : '\/install'/, 'each language must reach its own download page')
})

// Ahmed 17 Dec: the panel is a route inside the app (#admin), so a hand-typed /admin lands there instead of the
// 404 the route gate answers every unlisted path with. Measured on the live site before this: /admin returned 404.
test('a hand-typed /admin lands on the in-app panel route', async () => {
  const { onRequest } = await import('../functions/_middleware.js')
  const ctx = path => ({ request: new Request('https://rafeeq-eg.pages.dev' + path), next: async () => new Response('<html><body>ok</body></html>', { headers: { 'content-type': 'text/html' } }) })
  for (const path of ['/admin', '/admin/', '/Admin']) {
    const response = await onRequest(ctx(path))
    // 302: a permanent redirect is cached by the browser for good, so a panel that later moves off #admin would
    // leave returning visitors on an address that can no longer be corrected (independent review, 22 Dec 2026).
    assert.equal(response.status, 302, path)
    assert.equal(response.headers.get('location'), 'https://rafeeq-eg.pages.dev/#admin', path)
  }
  // It is a redirect, not a new open route: the panel itself is still served by the app, not by this middleware.
  const gate = await onRequest(ctx('/adminx'))
  assert.notEqual(gate.status, 302)
})

// Muse 17 Dec: three English pages are published (about, help, support); the schools and transit guides are not —
// they redirect to the download page, the same decision the Arabic /schools and /transit already follow. This test
// pins that split in both directions: the three must be routable, the two must redirect, and any other English path
// must stay refused. A route that slips back in, or a redirect that quietly disappears, turns it red.
// 18 Dec: the English privacy and terms pages are published and routable too, so the list is the
// real set of English pages with a file behind them, not the three the site started with. The
// install aliases (/en/apk, /en/download…) are redirects and are checked by the alias test.
const EN_PUBLISHED = ['/en/about', '/en/help', '/en/support', '/en/install', '/en/privacy', '/en/terms', '/en/delete-account']
const EN_REDIRECTED = ['/en/schools', '/en/transit']
test('the English site publishes exactly three pages and redirects the two guides', () => {
  // 18 Dec: read the route gate's own block. Scanning the whole file also picked up the install
  // aliases (/en/apk, /en/download…) and the no-store list, which are not published pages.
  const gateStart = src.indexOf('const PAGE_ROUTES = new Set([')
  const gateBlock = src.slice(gateStart, src.indexOf(']);', gateStart))
  const listed = new Set([...gateBlock.matchAll(/^\s*"([^"]+)",$/gm)].map(m => m[1]))
  for (const route of EN_PUBLISHED) {
    assert.ok(listed.has(route), 'published English page missing from the middleware: ' + route)
    const file = fs.existsSync(`public${route}/index.html`) || fs.existsSync(`public${route}.html`)
    assert.ok(file, 'route with no page behind it: ' + route)
  }
  // 18 Dec: the two guide rules are one regex with a language ternary now. The guarantee the test
  // owns is unchanged and still checked: each language lands on its own download page, and a swap
  // of the two targets would still fail because both are read from the same block.
  const guideAt = src.indexOf('const browsable =')
  assert.ok(guideAt >= 0, 'the middleware has no guide redirect rule')
  const guideBlock = src.slice(guideAt, guideAt + 320)
  assert.ok(guideBlock.includes('(en\\/)?(services|schools|transit)'), 'the rule must cover both languages')
  assert.match(guideBlock, /browsable\[1\] \? '\/en\/install' : '\/install'/, 'the English guides must redirect to the English download page, the Arabic ones to /install')
  for (const route of EN_REDIRECTED) assert.ok(!listed.has(route), 'a redirected English guide must not be a page: ' + route)
  const englishRoutes = [...listed].filter(route => route.startsWith('/en/'))
  assert.deepEqual(englishRoutes.sort(), [...EN_PUBLISHED].sort(), 'the middleware lists an English path nobody approved')
})

// 18 Dec: /en used to be rewritten to the Arabic root because the middleware believed SiteLanding read
// the path. 19 Dec (the owner's acceptance list): /en is the English version of the same landing, so it is answered
// by the app shell - not by a page of its own - and withEnglishShell() rewrites that shell to English.
test('/en is answered by the app shell and rewritten to English', () => {
  const handleAt = src.indexOf('async function handle(context)')
  const handleBlock = src.slice(handleAt)
  assert.match(handleBlock, /if \(path === "\/en"\) \{\s*const shell = await context\.env\.ASSETS\.fetch\(new URL\("\/index\.html", url\)\)/, '/en must be answered with the app shell')
  assert.match(src, /path === "\/en" \? await withEnglishShell\(handled\)/, 'the shell is rewritten to English for /en')
  assert.ok(!fs.existsSync('public/en/index.html'), 'a separate /en page would answer the address instead of the landing')
})

test('every published English page pairs with its Arabic page in both directions', () => {
  for (const route of EN_PUBLISHED) {
    const readPage = path => fs.existsSync(`public${path}/index.html`) ? fs.readFileSync(`public${path}/index.html`, 'utf8') : fs.readFileSync(`public${path}.html`, 'utf8')
    const en = readPage(route)
    const arPath = route.slice('/en'.length)
    const ar = readPage(arPath)
    for (const [page, self] of [[en, route], [ar, arPath]]) {
      const alt = (hreflang, path) => new RegExp(`hreflang="${hreflang}" href="https://rafeeq-eg\\.pages\\.dev${path}/?"`).test(page)
      assert.ok(alt('en', route), 'en alternate missing on ' + self)
      assert.ok(alt('ar', arPath), 'ar alternate missing on ' + self)
      assert.ok(page.includes('hreflang="x-default"'), 'x-default missing on ' + self)
    }
  }
  // The install pages are hand-written static files, not generated, so their pair is checked directly.
  for (const page of ['public/install.html', 'public/en/install.html']) {
    const html = fs.readFileSync(page, 'utf8')
    for (const href of ['https://rafeeq-eg.pages.dev/install', 'https://rafeeq-eg.pages.dev/en/install']) {
      assert.ok(html.includes(`hreflang="ar" href="${href}"`) || html.includes(`hreflang="en" href="${href}"`), 'install pair alternate missing on ' + page)
    }
    assert.ok(html.includes('hreflang="x-default" href="https://rafeeq-eg.pages.dev/install"'), 'x-default missing on ' + page)
    const alternates = [...html.matchAll(/<link rel="alternate"[^>]*>/g)].map(m => m[0])
    assert.ok(alternates.length === 3, 'expected ar, en and x-default on ' + page)
    for (const tag of alternates) assert.equal(tag.includes('.html"'), false, 'an alternate points at a URL that redirects: ' + tag)
  }
  // The two redirected guides are not paired: an alternate pointing at a 301 is a broken link.
  for (const page of ['public/en/schools/index.html', 'public/en/transit/index.html', 'public/schools/index.html']) {
    assert.equal(fs.readFileSync(page, 'utf8').includes('rel="alternate"'), false, 'a redirecting page carries an alternate: ' + page)
  }
})
