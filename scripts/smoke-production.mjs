import assert from 'node:assert/strict'
import { crawlSite } from './crawl-site.mjs'

// The app host, not the landing host: rafeeq-eg.vercel.app redirects to the landing site,
// which prunes /services by design, so the smoke could never pass against it.
const [sha,base='https://rafeeq-panel.pages.dev']=process.argv.slice(2)
assert.match(sha||'',/^[a-f0-9]{40}$/)
const get=async path=>{
  const response=await fetch(new URL(path,base),{cache:'no-store',signal:AbortSignal.timeout(12000)})
  assert.ok(response.ok,`${path}: HTTP ${response.status}`)
  return response
}

const metadata=await (await get('/build-info.json')).json()
assert.equal(metadata.sha,sha,'Production commit differs from the expected commit')
// No branch assertion: the Pages build writes an empty branch, so asserting 'main' failed on
// every correct deployment. The commit is identified by its sha, which is the stronger check.
assert.match(metadata.version,/^\d+\.\d+\.\d+$/)
assert.ok(Number.isInteger(metadata.build))
const routes=['/','/help','/services','/privacy','/?directory=products','/?card=check-the-source']
for(const route of routes){
  const response=await get(route)
  assert.match(response.headers.get('content-type')||'',/text\/html/)
  assert.match(await response.text(),/رفيق|Rafeeq/i,route)
  console.log('OK',route)
}
// Every internal link from the root has to answer 200 and must not be the 404 page. The route
// list above only covers pages someone remembered to add; the crawl covers what is actually
// linked, which is what a visitor follows.
const crawlBase = process.env.SMOKE_CRAWL_BASE || base
const crawl = await crawlSite(crawlBase, { log: message => console.log(message) })
for (const failure of crawl.failures) console.error('BROKEN', failure)
assert.equal(crawl.failures.length, 0, `Link crawl on ${crawlBase} found ${crawl.failures.length} broken page(s)`)
console.log(`OK link crawl on ${crawlBase} → ${crawl.checked} page(s), none broken`)

// The static manifest is the release floor (pinned by tests/liveBeta.test.mjs); the API is what
// the app actually updates against. Only the API proves the Functions bundle landed, so check it
// here rather than trusting the static file.
const apiBase = process.env.SMOKE_API_BASE || 'https://rafeeq-eg.pages.dev'
const apiResponse = await fetch(new URL('/api/account?action=android_release', apiBase), { cache: 'no-store', signal: AbortSignal.timeout(15000) })
assert.ok(apiResponse.ok, `/api/account: HTTP ${apiResponse.status} (Functions bundle missing?)`)
assert.match(apiResponse.headers.get('content-type') || '', /application\/json/, '/api/account: not JSON, the Functions bundle did not land')
const release = await apiResponse.json()
assert.match(release.version || '', /^\d+\.\d+\.\d+$/, 'API release version')
assert.ok(Number.isInteger(release.build), 'API release build')
assert.match(release.apkSha256 || '', /^[a-f0-9]{64}$/, 'API release apkSha256')
assert.ok(release.build >= metadata.build, `API build ${release.build} is behind the static floor ${metadata.build}`)
console.log(`OK /api/account → v${release.version} build ${release.build}`)
console.log(`Verified production ${metadata.sha} · v${metadata.version} · build ${metadata.build} · API v${release.version} build ${release.build}`)
