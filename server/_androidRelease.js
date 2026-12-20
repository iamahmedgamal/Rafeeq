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

// Why the last lookup failed, for the 503 body: only the HTTP status and its short
// status text, never the token and never a response body.
let lastFailure=''
const failLookup=(what,response)=>{
  const quota=response.headers&&typeof response.headers.get==='function'
    ?` limit=${response.headers.get('x-ratelimit-limit')||'?'} remaining=${response.headers.get('x-ratelimit-remaining')||'?'}`:''
  lastFailure=`${what} ${response.status}${response.statusText?' '+response.statusText:''}${quota}`
  console.error('release lookup failed',lastFailure)
  return null
}

async function readAssetRelease(fetcher, options) {
  const response = await fetcher(assetManifest, options)
  if (!response.ok) return failLookup('asset', response)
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
    const tag = String(release.tag_name || '')
    if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(tag) ||
        apk.browser_download_url !== 'https://github.com/iamahmedgamal/Rafeeq-native/releases/download/' + tag + '/' + apk.name) continue
    return {
      version, build, packageName: baseline.packageName, apkSha256: digest.slice(7), apkUrl: apk.browser_download_url,
      ...(Number.isInteger(apk.size) && apk.size > 0 ? { size: apk.size } : {}),
      publishedAt: release.published_at, sourceRepo: 'Rafeeq-native', signerVerified: false
    }
  }
  return null
}

async function egAndroidRelease(fetcher=fetch) {
  lastFailure=''
  const token=String(globalThis.process?.env?.GITHUB_TOKEN||'').trim()
  const options={signal:AbortSignal.timeout(3500),...(token&&fetcher===fetch?{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}}:{})}
  const fromAsset=await readAssetRelease(fetcher,options)
  if(fromAsset)return fromAsset
  const response=await fetcher(latest,options)
  if(!response.ok)return failLookup('github',response)
  const head=await response.json()
  const newest=await readRelease(head,fetcher,options)
  if(newest)return newest
  // A staged release can take over the APK alias before its verified receipt arrives.
  const history=await fetcher(latest.replace('/latest','?per_page=5'),options)
  if(!history.ok)return failLookup('github history',history)
  const releases=await history.json()
  if(!Array.isArray(releases)){lastFailure=lastFailure||'release list not verifiable';return null}
  for(const release of releases.filter(row=>row.tag_name!==head.tag_name)){
    const verified=await readRelease(release,fetcher,options)
    if(verified)return verified
  }
  lastFailure=lastFailure||'release not verifiable'
  return null
}

// The site serves the newest of the two: the verified Rafeeq-eg release, or a Rafeeq-native build that is newer by
// publish date. A native build only wins on date - it never overrides a verified release that is equally new.
export async function publishedAndroidRelease(fetcher=fetch) {
  const verified = await egAndroidRelease(fetcher)
  const token=String(globalThis.process?.env?.GITHUB_TOKEN||'').trim()
  const options={signal:AbortSignal.timeout(3500),...(token&&fetcher===fetch?{headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json'}}:{})}
  const native = await nativeAndroidRelease(fetcher, options)
  if (!native) return verified
  if (!verified) return native
  const verifiedAt = Date.parse(verified.publishedAt || '')
  const nativeAt = Date.parse(native.publishedAt || '')
  // Both dates known: the later publish wins. The verified release often carries no date at all (it comes from the
  // asset manifest, which does not record one), and comparing NaN silently kept the older file - so when a date is
  // missing the build number decides instead of the comparison quietly failing.
  const newer = Number.isFinite(verifiedAt) && Number.isFinite(nativeAt)
    ? nativeAt > verifiedAt
    : native.build > Number(verified.build || 0)
  return newer ? native : verified
}

// Last verified release, kept per instance: a rate-limited GitHub lookup serves it for up to 6 hours.
let lastGood=null
const STALE_MS=6*3600*1000
export async function handleAndroidRelease(res) {
  try {
    let release=await publishedAndroidRelease()
    if(release)lastGood={release,at:Date.now()}
    else if(lastGood&&Date.now()-lastGood.at<STALE_MS)release=lastGood.release
    if(release){
      res.setHeader('Cache-Control','public, s-maxage=60')
      return res.status(200).json(release)
    }
  }catch(e){
    lastFailure='network '+String((e&&e.name)||e).slice(0,40)
    if(lastGood&&Date.now()-lastGood.at<STALE_MS){res.setHeader('Cache-Control','public, s-maxage=60');return res.status(200).json(lastGood.release)}
  }
  res.setHeader('Cache-Control','no-store')
  return res.status(503).json({error:'Published Android release could not be verified',...(lastFailure?{reason:lastFailure}:{})})
}
