import fs from 'node:fs'
import {compareShell} from './check-panel-shell.mjs'

// After a deploy: does the live site answer what the build says it should?
//
// Three kinds of path, three correct answers, and the last two are easy to get wrong:
//   - a listed page (/about, /help, /install ...) answers 200, after at most a trailing-slash redirect
//   - a service page answers 301 to the download page, because Ahmed decided on 15 December 2026 that the site is
//     a download-focused introduction, not a browsable copy of the app (functions/_middleware.js, `browsable`).
//     The same rule catches /schools and /transit. Asserting 200 on those would fail on every correct deployment,
//     which is how a check gets deleted instead of trusted.
//   - a path that was never a page answers 404, not the marketing homepage
//
//   node scripts/check-deploy.mjs <sha> [base]
const argv = process.argv.slice(2)
const flag = name => argv.includes(name)
const value = name => { const i = argv.indexOf(name); return i > -1 ? argv[i + 1] : undefined }
const ifLive = flag('--if-live')
const waitSeconds = Math.max(0, Number(value('--wait') || 0))
const [expectedSha, base = 'https://rafeeq-eg.pages.dev'] = argv.filter((a, i) =>
  !a.startsWith('--') && !(i > 0 && argv[i - 1] === '--wait'))
if (!/^[a-f0-9]{40}$/.test(expectedSha || '')) {
  console.error('usage: node scripts/check-deploy.mjs <40-char sha> [base]')
  process.exit(2)
}

const middleware = fs.readFileSync(new URL('../functions/_middleware.js', import.meta.url), 'utf8')
const listed = [...middleware.matchAll(/^\s*"([^"]+)",$/gm)].map(m => m[1])
const routes = listed.filter(entry => entry.startsWith('/'))
const serviceIds = fs
  .readdirSync(new URL('../public/services', import.meta.url), { withFileTypes: true })
  .filter(d => d.isDirectory() && fs.existsSync(new URL(`../public/services/${d.name}/index.html`, import.meta.url)))
  .map(d => d.name)

const BROWSABLE = /^\/(en\/)?(services|schools|transit)(\/|$)/
const get = async (path) => fetch(new URL(path, base), { redirect: 'manual', signal: AbortSignal.timeout(15000) })

// Follow at most two hops and report the last answer, so a trailing-slash redirect is not a failure.
const follow = async (path) => {
  let response = await get(path)
  for (let hop = 0; hop < 2 && response.status >= 300 && response.status < 400; hop++) {
    const location = response.headers.get('location') || ''
    if (!location) break
    response = await get(location.startsWith('http') ? location : location)
  }
  return response
}

const failures = []
const check = (label, ok, detail) => { if (!ok) failures.push(`${label}: ${detail}`) }

// 1. the deployed commit is the one we asked about
const infoResponse = await get('/build-info.json')
check('/build-info.json', infoResponse.ok, `HTTP ${infoResponse.status}`)
let info = {}
try { info = await infoResponse.json() } catch { failures.push('/build-info.json: not JSON') }
// A deploy takes a minute or two to land, and this site's builds have taken longer than that on a busy queue.
// Waiting a bounded moment keeps the push run useful without turning the job into a long poll; past the bound the
// check has not verified anything, and an unverified check that exits 0 is a green badge that means nothing.
const deadline = Date.now() + waitSeconds * 1000
while (ifLive && info.sha !== expectedSha && Date.now() < deadline) {
  await new Promise(r => setTimeout(r, 5000))
  try { info = await (await get('/build-info.json')).json() } catch { /* keep the last answer */ }
}
if (ifLive && info.sha !== expectedSha) {
  // Could not verify: the build this push produced is not the one the site is serving. Fail loudly instead of
  // reporting a pass nobody earned - a green check is read as proof, and proof of nothing is worse than no check.
  console.log(`could not verify: serving ${info.sha || '(no sha)'}, expected ${expectedSha} after ${waitSeconds}s`)
  console.log('the deploy has not landed yet; run this again once it has, or raise --wait')
  process.exit(1)
}
check('build-info.sha', info.sha === expectedSha, `deployed ${info.sha} · expected ${expectedSha}`)
if (info.assetsHash?.main) {
  const asset = await get('/' + String(info.assetsHash.main).replace(/^\//, ''))
  check('main asset', asset.ok, `${info.assetsHash.main}: HTTP ${asset.status}`)
  // A bundle that exists is not the same as a bundle the browser will load: the shell has to name it. On 20 Dec 2026
  // a shipped fix looked missing for exactly this reason, so the two names are compared here (see check-panel-shell).
  const shell = await get('/')
  const html = shell.ok ? await shell.text() : ''
  const compared = compareShell(html, info.assetsHash.main)
  check(
    'shell main asset',
    compared.ok,
    `index.html names ${compared.named.join(', ') || '(none)'} · build-info.json names ${compared.wanted}`
  )
}

// 2. every listed route ends on a real page
let routesChecked = 0
let routeRedirects = 0
for (const route of routes) {
  routesChecked++
  const first = await get(route)
  const browsable = BROWSABLE.test(route)
  if (browsable) {
    const location = first.headers.get('location') || ''
    if (first.status === 301 && /\/install$/.test(location)) routeRedirects++
    else check(route, false, `expected 301 to /install, got HTTP ${first.status} · ${location || '(no location)'}`)
    continue
  }
  const final = await follow(route)
  check(route, final.status === 200, `HTTP ${final.status}`)
  if (final.status === 200) {
    const type = final.headers.get('content-type') || ''
    check(route + ' content-type', /text\/html/.test(type), type || '(none)')
  }
}

// 3. every generated service page goes to the download page, and that page is there
let servicesChecked = 0
let redirects = 0
for (const id of serviceIds) {
  const response = await get(`/services/${id}`)
  servicesChecked++
  const location = response.headers.get('location') || ''
  if (response.status === 301 && /\/install$/.test(location)) redirects++
  else check(`/services/${id}`, false, `HTTP ${response.status} · location ${location || '(none)'}`)
}
const install = await get('/install')
check('/install', install.status === 200, `HTTP ${install.status}`)

// 4. a path that was never a page is a 404, never the homepage
const missing = await get('/this-path-was-never-a-page-' + Date.now())
check('unknown path', missing.status === 404, `HTTP ${missing.status} (a 200 here means the SPA shell swallowed it)`)

console.log(`deployed sha      : ${info.sha}`)
console.log(`listed routes     : ${routesChecked} checked (${routeRedirects} of them the download redirect, by design)`)
console.log(`service pages     : ${servicesChecked} checked, ${redirects} redirect to /install`)
console.log(`unknown path      : HTTP ${missing.status}`)
console.log(`failures          : ${failures.length}`)
for (const failure of failures) console.log('  ' + failure)
process.exit(failures.length ? 1 : 0)
