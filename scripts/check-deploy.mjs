import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {compareShell} from './check-panel-shell.mjs'
import {buildInputs} from './build-gate.mjs'
import {compareServedIndex} from './check-transport-live.mjs'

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
const get = async (path) => fetch(new URL(path, base), { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(15000) })

// build-info.json is served from Cloudflare's edge cache, so a plain read can answer with the previous deploy minutes
// after a new one is live - it is how a build that had landed looked like it had not (20 Dec 2026). Every build-info
// read carries a unique query so the edge has nothing to match, and the answer is the deployed commit, not a copy of
// an older one. The same rule applies to anyone checking a deploy by hand.
const freshInfo = async () => {
  const response = await fetch(new URL(`/build-info.json?_=${Date.now()}`, base), { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(15000) })
  return { ok: response.ok, status: response.status, json: () => response.json() }
}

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
const infoResponse = await freshInfo()
check('/build-info.json', infoResponse.ok, `HTTP ${infoResponse.status}`)
let info = {}
try { info = await infoResponse.json() } catch { failures.push('/build-info.json: not JSON') }
// A deploy takes a minute or two to land, and this site's builds have taken longer than that on a busy queue.
// Waiting a bounded moment keeps the push run useful without turning the job into a long poll; past the bound the
// check has not verified anything, and an unverified check that exits 0 is a green badge that means nothing.
const deadline = Date.now() + waitSeconds * 1000
while (ifLive && info.sha !== expectedSha && Date.now() < deadline) {
  await new Promise(r => setTimeout(r, 5000))
  try { info = await (await freshInfo()).json() } catch { /* keep the last answer */ }
}
// A push that changed nothing the build reads produces no new deploy: the build gate skips it on purpose (a docs,
// test or workflow commit should not spend three Cloudflare builds). Expecting the site to serve that commit's sha
// would leave this check red on every such push - a red that measures nothing, which is what taught people to ignore
// it in the first place. So the served sha is accepted when every file between it and this push is one the build
// ignores, and the route, page and shell checks below still run against the build the site is actually serving.
// Anything the build reads keeps the strict rule: the site must serve this push.
// What a build reads comes from the build gate itself (scripts/build-gate.mjs buildInputs). This file used to keep its
// own two lists, and on 28 Dec 2026 they disagreed with the gate: README.md read as "1 file(s) the build reads", so a
// docs push was red for a deploy the site had correctly not made.
const skippedBuild = (served, expected) => {
  const out = {ok: false, why: ''}
  if (!/^[a-f0-9]{40}$/.test(String(served || ''))) return {...out, why: 'the site served no sha'}
  try { execFileSync('git', ['merge-base', '--is-ancestor', served, expected], {stdio: 'ignore'}) }
  catch { return {...out, why: `${served} is not an ancestor of ${expected}`} }
  let changed = []
  try { changed = execFileSync('git', ['diff', '--name-only', served, expected], {encoding: 'utf8'}).split('\n').filter(Boolean) }
  // Unknown, not failed (main, 28 Dec 2026: «لو الـAPI مش راجع، الفحص يبقى skipped: unknown مش failed»). A check that
  // could not read the answer has not found a missing deploy.
  catch (error) { return {...out, unknown: true, why: `could not read the diff: ${error.message}`} }
  if (!changed.length) return {ok: true, why: 'no files changed between the served sha and this push', changed}
  const built = buildInputs(changed)
  if (built.length) return {...out, why: `this push changed ${built.length} file(s) the build reads, starting with ${built[0]}`}
  return {ok: true, why: `${changed.length} file(s) changed, all ignored by the build gate`, changed}
}

let acceptedSkippedBuild = false
if (ifLive && info.sha !== expectedSha) {
  const skipped = skippedBuild(info.sha, expectedSha)
  if (skipped.ok || skipped.unknown) {
    acceptedSkippedBuild = true
    if (skipped.unknown) console.log(`::notice::deploy check skipped: unknown - ${skipped.why}. The routes are still checked against the build the site serves, but whether this push should have built one is unknown.`)
    else console.log(`serving ${info.sha}: ${skipped.why}, so no new build was expected`)
  } else {
  // Could not verify: the build this push produced is not the one the site is serving. Fail loudly instead of
  // reporting a pass nobody earned - a green check is read as proof, and proof of nothing is worse than no check.
    console.log(`could not verify: serving ${info.sha || '(no sha)'}, expected ${expectedSha} after ${waitSeconds}s`)
    console.log(`  ${skipped.why}`)
    console.log('the deploy has not landed yet; run this again once it has, or raise --wait')
    process.exit(1)
  }
}
if (!acceptedSkippedBuild) check('build-info.sha', info.sha === expectedSha, `deployed ${info.sha} · expected ${expectedSha}`)
// The bundle and build-info.json do not land together. On 22 Dec 2026 this check read the new sha from
// build-info.json and got HTTP 404 for that same build's bundle: a rollout window, reported as a defect, on a deploy
// that was healthy two minutes later. The bundle gets the same bounded wait the sha gets - one window, the one the
// caller asked for - and only a bundle still missing when that window closes is a failure.
async function getWhenReady(path) {
  let response = await get(path)
  while (!response.ok && ifLive && Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 5000))
    response = await get(path)
  }
  return response
}
if (info.assetsHash?.main) {
  const asset = await getWhenReady('/' + String(info.assetsHash.main).replace(/^\//, ''))
  check('main asset', asset.ok, `${info.assetsHash.main}: HTTP ${asset.status}`)
  // A production bundle that points Firebase at localhost is not a slow site, it is a dead one: on 21 Dec 2026 a
  // VITE_FIREBASE_EMULATORS=1 line in .env.production reached main, and every deploy for four hours sent sign-in and
  // Firestore to 127.0.0.1 - the dashboard could not sign anyone in. The build gate cannot see an env file, so the
  // bundle the site actually serves is read for the emulator hosts, on every push.
  const emulatorHosts = ['127.0.0.1:9099', 'localhost:9099', '127.0.0.1:8085', 'localhost:8085']
  const servedSource = asset.ok ? await asset.text() : ''
  const emulatorHost = emulatorHosts.find(host => servedSource.includes(host))
  check(
    'main asset emulator wiring',
    asset.ok && !emulatorHost,
    emulatorHost ? `the served bundle points Firebase at ${emulatorHost}` : `HTTP ${asset.status}`
  )
  // A bundle that exists is not the same as a bundle the browser will load: the shell has to name it. On 20 Dec 2026
  // a shipped fix looked missing for exactly this reason, so the two names are compared here (see check-panel-shell).
  // The two files can land a moment apart, though: on 21 Dec 2026 build-info.json answered the new commit while `/`
  // still served the previous shell 76s into the run, and the check called a rollout window a defect. So the shell is
  // re-read for a bounded settle window, and only a shell that never names the published bundle fails.
  const settleMs = 90_000
  const settleUntil = Date.now() + settleMs
  let compared = { ok: false, named: [], wanted: String(info.assetsHash.main).replace(/^\//, '') }
  let shellNote = ''
  for (let attempt = 0; ; attempt++) {
    const shell = await get('/')
    const html = shell.ok ? await shell.text() : ''
    if (!shell.ok) shellNote = `shell: HTTP ${shell.status}`
    compared = compareShell(html, info.assetsHash.main)
    if (compared.ok || Date.now() >= settleUntil) break
    await new Promise(r => setTimeout(r, 5000))
  }
  check(
    'shell main asset',
    compared.ok,
    shellNote || `index.html names ${compared.named.join(', ') || '(none)'} · build-info.json names ${compared.wanted}`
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

// 5. the transport index the app reads is the one this build committed - the bytes first, then the values, so a
// failure says what changed (scripts/check-transport-live.mjs has the rule and the reason it compares values too).
const committedPath = new URL('../public/data/transport-prices.index.json', import.meta.url)
// Absent from the checkout, the comparison below would be skipped and the check would report nothing about the file
// it exists to watch: a guard that cannot fail. This says so instead (the deploy-check workflow lists the file).
check('transport index committed', fs.existsSync(committedPath), 'public/data/transport-prices.index.json is not in this checkout')
if (fs.existsSync(committedPath)) {
  const servedResponse = await get('/data/transport-prices.index.json')
  const servedText = await servedResponse.text()
  const problems = compareServedIndex(fs.readFileSync(committedPath), servedText)
  for (const problem of problems) check('transport index', false, problem)
  if (!problems.length) check('transport index', true, 'served bytes are the committed bytes')
}

console.log(`deployed sha      : ${info.sha}`)
console.log(`listed routes     : ${routesChecked} checked (${routeRedirects} of them the download redirect, by design)`)
console.log(`service pages     : ${servicesChecked} checked, ${redirects} redirect to /install`)
console.log(`unknown path      : HTTP ${missing.status}`)
console.log(`failures          : ${failures.length}`)
for (const failure of failures) console.log('  ' + failure)
process.exit(failures.length ? 1 : 0)
