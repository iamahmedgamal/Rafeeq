const github = 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/'
const latest = 'https://api.github.com/repos/iamahmedgamal/Rafeeq-eg/releases/latest'
const signer = '8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73'
const assetBase = 'https://github.com/iamahmedgamal/Rafeeq-eg/releases/'
// The release workflow publishes android-release.json next to the APK. That public asset needs
// no token and no API quota, unlike api.github.com, whose unauthenticated budget is 60/hour per
// IP and is exhausted on Cloudflare's shared egress.
const assetManifest = assetBase + 'latest/download/android-release.json'
const baseline = { version:'2.8.0', build:280, apkSha256:'abb11907ff9e7971ed9d600fd7941ca260d625a65d1f55cc1d766b68e5066ea5', packageName:'eg.rafeeq.app', signer }

async function readRelease(release,fetcher,options) {
  const tag=release.tag_name
  if(!/^v\d+\.\d+\.\d+$/.test(tag)||release.draft||release.prerelease)return null
  const root=github+tag+'/'
  const assets=Array.isArray(release.assets)?release.assets:[]
  const apkUrl=root+'rafeeq.apk'
  const apk=assets.find(row=>row.name==='rafeeq.apk'&&row.browser_download_url===apkUrl&&row.state==='uploaded')
  if(!apk||!/^[1-9]\d*$/.test(String(apk.size)))return null
  const details={size:Number(apk.size),...(typeof release.published_at==='string'?{publishedAt:release.published_at}:{})}
  if(tag==='v'+baseline.version&&apk.digest==='sha256:'+baseline.apkSha256)return {...baseline,apkUrl,...details}
  const metadataUrl=root+'android-release.json'
  if(!assets.some(row=>row.name==='android-release.json'&&row.browser_download_url===metadataUrl&&row.state==='uploaded'&&row.size<8192))return null
  const metadata=await fetcher(metadataUrl,options)
  if(!metadata.ok)return null
  const record=await metadata.json()
  if(record.packageName!==baseline.packageName||record.signer!==signer||
    record.version!==tag.slice(1)||!Number.isInteger(record.build)||record.build<=baseline.build||
    !/^[a-f0-9]{64}$/.test(record.apkSha256)||apk.digest!=='sha256:'+record.apkSha256||
    (record.size!==undefined&&record.size!==details.size))return null
  const {version,build,packageName,apkSha256}=record
  return {version,build,packageName,apkSha256,signer,apkUrl,...details,
    ...(/^[a-f0-9]{40}$/.test(record.commitSha||'')?{commitSha:record.commitSha}:{}),
    ...(/^\d{1,20}$/.test(record.workflowRunId||'')?{workflowRunId:record.workflowRunId}:{}),
    ...(typeof record.notes==='string'?{notes:record.notes.slice(0,4000)}:{})}
}

// Why this lookup failed, for the 503 body: only the HTTP status and its short status text, never the token and
// never a response body. It travels in a per-request state object rather than in a module variable, because one
// instance answers several requests: a shared variable let one request report another's failure, or clear it while
// the other was still reading (24 Dec 2026).
const failLookup=(what,response,state)=>{
  const quota=response.headers&&typeof response.headers.get==='function'
    ?` limit=${response.headers.get('x-ratelimit-limit')||'?'} remaining=${response.headers.get('x-ratelimit-remaining')||'?'}`:''
  const reason=`${what} ${response.status}${response.statusText?' '+response.statusText:''}${quota}`
  if(state)state.failure=reason
  console.error('release lookup failed',reason)
  return null
}

async function readAssetRelease(fetcher, options, state) {
  const response = await fetcher(assetManifest, options)
  if (!response.ok) return failLookup('asset', response, state)
  const record = await response.json().catch(() => null)
  if (!record) return null
  const version = String(record.version || '')
  if (record.packageName !== baseline.packageName || record.signer !== signer ||
    !/^\d+\.\d+\.\d+$/.test(version) || !Number.isInteger(record.build) || record.build <= baseline.build ||
    !/^[a-f0-9]{64}$/.test(String(record.apkSha256 || ''))) return null
  return {
    version, build: record.build, packageName: record.packageName, apkSha256: record.apkSha256, signer,
    apkUrl: `${assetBase}download/v${version}/rafeeq.apk`,
    ...(Number.isInteger(record.size) && record.size > 0 ? { size: record.size } : {}),
    ...(/^[a-f0-9]{40}$/.test(record.commitSha || '') ? { commitSha: record.commitSha } : {}),
    ...(/^\d{1,20}$/.test(String(record.workflowRunId || '')) ? { workflowRunId: record.workflowRunId } : {}),
    ...(typeof record.notes === 'string' ? { notes: record.notes.slice(0, 4000) } : {})
  }
}

// The release Ahmed actually builds ships from `Rafeeq-native`, and those tags are not `vX.Y.Z` and carry no
// android-release.json, so the strict reader above refuses them - correctly, because it verifies a published signer.
// The newest build therefore sat on Rafeeq-native while the site served a release from 6 December (19 Dec 2026).
//
// This reader takes the newest release from that repo by publish date - not by GitHub's `latest`, which skips every
// prerelease - and keeps every check that is still possible without downloading the APK: the asset name has to encode
// the version and the build, and GitHub's own sha256 digest of the uploaded file has to be present, so the bytes a
// visitor downloads are the bytes the release published. What it cannot do is confirm the signing key; that claim
// rests on the release coming from our own repo and workflow, and the record says so (`signerVerified:false`).
const NATIVE_RELEASES = 'https://api.github.com/repos/iamahmedgamal/Rafeeq-native/releases?per_page=10'
const NATIVE_ASSET = /^rafeeq-native-(\d+\.\d+\.\d+)-build(\d+)(?:-[a-f0-9]{8})?\.apk$/
export async function nativeAndroidRelease(fetcher = fetch, options = {}) {
  let response
  try { response = await fetcher(NATIVE_RELEASES, options) } catch { return null }
  if (!response.ok) return null
  let list
  try { list = await response.json() } catch { return null }
  if (!Array.isArray(list)) return null
  const byDate = list.filter(row => row && row.draft !== true && typeof row.published_at === 'string')
    .sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))
  for (const release of byDate) {
    const assets = Array.isArray(release.assets) ? release.assets : []
    const apk = assets.find(row => row && row.state === 'uploaded' && NATIVE_ASSET.test(String(row.name)))
    if (!apk) continue
    const match = String(apk.name).match(NATIVE_ASSET)
    const version = match[1]
    const build = Number(match[2])
    const digest = String(apk.digest || '')
    if (!/^sha256:[a-f0-9]{64}$/.test(digest)) continue
    if (!Number.isInteger(build) || build <= baseline.build) continue
    if (!/^https:\/\/github\.com\//.test(String(apk.browser_download_url || ''))) continue
    return {
      version, build, packageName: baseline.packageName, apkSha256: digest.slice(7), apkUrl: apk.browser_download_url,
      ...(Number.isInteger(apk.size) && apk.size > 0 ? { size: apk.size } : {}),
      publishedAt: release.published_at, sourceRepo: 'Rafeeq-native', signerVerified: false
    }
  }
  return null
}

export const REQUEST_TIMEOUT_MS = 9000

// One retry on the whole lookup: a slow first call is usually a slow edge, not a slow GitHub, and the second attempt is
// cheap when the first failed on the clock.
async function egAndroidRelease(fetcher=fetch, state={}) {
  state.failure=''
  const token=String(globalThis.process?.env?.GITHUB_TOKEN||'').trim()
  // 21 Dec 2026: 3.5s was too short for a chain of up to four GitHub calls, and when it fired the endpoint answered 503
  // to every device - which on an update day means nobody is told there is an update. Nine seconds, and the whole lookup
  // is retried once below.
  const options={signal:AbortSignal.timeout(REQUEST_TIMEOUT_MS),...(token&&fetcher===fetch?{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}}:{})}
  const fromAsset=await readAssetRelease(fetcher,options,state).catch(() => null)
  if(fromAsset)return fromAsset
  const response=await fetcher(latest,options)
  if(!response.ok)return failLookup('github',response,state)
  const head=await response.json()
  const newest=await readRelease(head,fetcher,options)
  if(newest)return newest
  // A staged release can take over the APK alias before its verified receipt arrives.
  const history=await fetcher(latest.replace('/latest','?per_page=5'),options)
  if(!history.ok)return failLookup('github history',history,state)
  const releases=await history.json()
  if(!Array.isArray(releases)){state.failure=state.failure||'release list not verifiable';return null}
  for(const release of releases.filter(row=>row.tag_name!==head.tag_name)){
    const verified=await readRelease(release,fetcher,options)
    if(verified)return verified
  }
  state.failure=state.failure||'release not verifiable'
  return null
}

// Public downloads accept only the canonical signed website release. The native listing above is diagnostic-only:
// a GitHub asset digest alone does not establish an APK's signing identity.
export async function publishedAndroidRelease(fetcher=fetch, state={}) {
  // Only the public repository's signed website receipt is eligible for the public download channel.
  return egAndroidRelease(fetcher, state)
}

// Last verified release, kept per instance and now also stored: a serverless instance is cold far more often than the
// six-hour window is long, so an in-process copy almost never helped the request that needed it (21 Dec 2026 - every
// call answered 503 while GitHub was slow, and the app reads this to learn there is an update at all).
let lastGood=null
const STALE_MS=6*3600*1000
// A stored copy is served for a day, and says so: a stale answer that names its own age is honest, a 503 on an update
// day is not. Beyond a day the endpoint refuses again rather than telling devices about a release that may be gone.
export const STORED_MAX_MS=24*3600*1000
// A first request with nothing stored waits at most this long before it answers with what it has.
export const FIRST_LOOK_MS=2500
// A caller may ask for a synchronous refresh (?refresh=1) instead of the stored copy. It is honoured only when the copy is
// older than this, so the endpoint cannot be used to hammer GitHub: a request inside the window is answered from the store
// exactly as it would have been (24 Dec 2026).
export const REFRESH_MIN_MS=10*60*1000
const RELEASE_DOC='settings/androidRelease'

const serve=(res,release,extra)=>{res.setHeader('Cache-Control','public, s-maxage=60');return res.status(200).json({...release,...(extra||{})})}

// Stale-while-revalidate (21 Dec 2026): a stored release is answered immediately and the GitHub lookup happens behind the
// response. Waiting for it made a screen that reads this take 18.5 seconds while GitHub was slow - the answer was already in
// hand and the reader was paying for a refresh nobody asked for.
//
// The refresh is best effort: if the platform ends the request before it finishes, the stored copy simply stays and the next
// request starts another. That is why the copy is never treated as fresh - it is served with stale:true and its own
// verifiedAt, so a reader always knows how old the answer is.
async function refreshInBackground(store, fetcher) {
  const { writeDoc } = store || {}
  if (!writeDoc) return
  const state = {}
  try {
    let release = null
    for (let attempt = 0; attempt < 2 && !release; attempt++) {
      try { release = await publishedAndroidRelease(fetcher, state) } catch (e) { state.failure = 'network ' + String((e && e.name) || e).slice(0, 40) }
    }
    if (!release) return
    lastGood = { release, at: Date.now() }
    await writeDoc(RELEASE_DOC, { ...release, verifiedAt: new Date().toISOString() })
  } catch {}
}

export async function handleAndroidRelease(res, store = {}, { fetcher = fetch, waitUntil = null, force = false } = {}) {
  const { readDoc, writeDoc } = store
  const background = task => { if (typeof waitUntil === 'function') { try { waitUntil(task) } catch {} } else { task.catch(() => {}) } }
  // 1. A stored release answers the request. No network on this path - unless the caller asked for a refresh and the copy
  // is older than REFRESH_MIN_MS, in which case the lookup below runs inside the request and its result is written.
  let forcedLookup = false
  if (readDoc) {
    try {
      const doc = await readDoc(RELEASE_DOC)
      const stored = doc && doc.ok === true ? doc.data : null
      const at = stored && Date.parse(stored.verifiedAt)
      if (force && stored && Number.isFinite(at) && Date.now() - at >= REFRESH_MIN_MS) forcedLookup = true
      if (!forcedLookup && stored && Number.isFinite(at) && Date.now() - at < STORED_MAX_MS) {
        background(refreshInBackground(store, fetcher))
        const { verifiedAt, ...rest } = stored
        return serve(res, rest, { stale: true, verifiedAt })
      }
    } catch {}
  }
  if (!forcedLookup && lastGood && Date.now() - lastGood.at < STALE_MS) {
    background(refreshInBackground(store, fetcher))
    return serve(res, lastGood.release, { stale: true, verifiedAt: new Date(lastGood.at).toISOString() })
  }
  // 2. Nothing stored: look, but not for long. Two seconds is the ceiling for a first request that has no answer to give.
  let release = null
  const state = {}
  const deadline = Date.now() + FIRST_LOOK_MS
  try {
    release = await Promise.race([
      publishedAndroidRelease(fetcher, state),
      new Promise(resolve => setTimeout(() => resolve(null), FIRST_LOOK_MS)),
    ])
  } catch (e) { state.failure = 'network ' + String((e && e.name) || e).slice(0, 40) }
  if (release) {
    lastGood = { release, at: Date.now() }
    if (writeDoc) { try { await writeDoc(RELEASE_DOC, { ...release, verifiedAt: new Date().toISOString() }) } catch {} }
    return serve(res, release)
  }
  void deadline
  res.setHeader('Cache-Control','no-store')
  return res.status(503).json({error:'تعذر التحقق من إصدار أندرويد المنشور.', code:'android_release_unverified', ...(state.failure?{reason:state.failure}:{})})
}
