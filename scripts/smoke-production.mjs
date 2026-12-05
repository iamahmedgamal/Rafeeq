import assert from 'node:assert/strict'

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
console.log(`Verified production ${metadata.sha} · v${metadata.version} · build ${metadata.build}`)
