// Provider counters are nonnegative safe integers. Missing/malformed is unavailable,
// not zero; zero is a valid confirmed result.
export function requireMetricCount(value){
 if(!Number.isSafeInteger(value)||value<0)throw {code:'invalid-response'}
 return value
}
// The files GitHub serves for a release, whatever they are called. One release carries `rafeeq.apk`; a test build
// carries names like `Rafeeq-2.10.73-build-433-signed.apk`. A name is not a reason to void the whole page.
export function apkAssetsOf(release){
 if(!release||!Array.isArray(release.assets))return []
 return release.assets.filter(asset=>asset&&typeof asset.name==='string'&&/\.apk$/i.test(asset.name))
}
// One release's APK downloads: every APK file it published, each counted by its own GitHub counter, so a release with
// several files reports what was actually downloaded from it. A file whose counter is malformed is skipped rather than
// failing the release, and a release with no APK file at all contributes nothing (null, not zero).
export function releaseApkDownloads(release){
 let total=0,seen=false
 for(const asset of apkAssetsOf(release)){
  if(!Number.isSafeInteger(asset.download_count)||asset.download_count<0)continue
  total+=asset.download_count;seen=true
 }
 return seen?requireMetricCount(total):null
}
// A release nobody can install from the published APK link: a draft, a pre-release, or a build tag the CI writes for
// its own testers (`v2.10.73-test433`, `apk-2.10.71-build-422`). Its downloads are our test installs, not people
// installing the app, and on 2026-12-12 eleven of them put 64 downloads into a number the owner read as people.
export function isTestRelease(release){
 if(!release)return true
 if(release.draft===true||release.prerelease===true)return true
 return /-test\d*|build-\d+|build\d+/i.test(String(release.tag_name||''))
}
// Downloads of published APK files from the launch-night build onward. Test builds are left out: they are not an
// install of the published app. GitHub keeps one counter per file, so a release that cannot be dated is left out too
// instead of stopping the count: the number is a sum of what could be placed after launch, and the foot on the screen
// says which window it covers.
export function apkDownloadsSince(releases,cutMs){
 if(!Array.isArray(releases))throw {code:'invalid-response'}
 let total=0
 for(const release of releases){
  const published=Date.parse(release?.published_at)
  if(!Number.isFinite(published)||published<cutMs)continue
  if(isTestRelease(release))continue
  const count=releaseApkDownloads(release)
  if(count!=null)total+=count
 }
 return requireMetricCount(total)
}

// The newest release that is actually published to people: not a draft, not a pre-release. Its tag names the version
// (`v2.10.56`, `apk-2.10.71-build-422`), so the number is read from the release list the screen already fetches
// instead of from a record that can fall behind it.
export function latestPublishedRelease(releases){
 if(!Array.isArray(releases))return null
 let best=null
 for(const release of releases){
  if(isTestRelease(release))continue
  const published=Date.parse(release.published_at)
  if(!Number.isFinite(published))continue
  const version=String(release.tag_name||'').match(/(\d+\.\d+\.\d+)/)
  if(!version)continue
  if(!best||published>best.publishedAt)best={version:version[1],tag:String(release.tag_name||''),publishedAt:published,apkUrl:String(release.html_url||'')}
 }
 return best
}
// The newest build of any kind, pre-release included: the line that keeps "latest published" from being read as
// "latest build" on a screen that shows both.
export function newestBuildTag(releases){
 if(!Array.isArray(releases))return null
 let best=null
 for(const release of releases){
  if(!release||release.draft===true)continue
  const published=Date.parse(release.published_at)
  if(!Number.isFinite(published))continue
  if(!best||published>best.publishedAt)best={tag:String(release.tag_name||''),publishedAt:published,prerelease:release.prerelease===true}
 }
 return best
}

// A version label is digits separated by dots. The version card also carries a bucket for everything unlisted
// («غير ذلك»), and a bucket is not a release: comparing it with the release list once reported a published app as an
// unpublished release that needs review.
export const isVersionLabel = v => /^\d+(\.\d+)*$/.test(String(v ?? '').trim())
