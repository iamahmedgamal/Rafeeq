// Provider counters are nonnegative safe integers. Missing/malformed is unavailable,
// not zero; zero is a valid confirmed result.
export function requireMetricCount(value){
 if(!Number.isSafeInteger(value)||value<0)throw {code:'invalid-response'}
 return value
}
export function latestApkDownloadCount(release){
 if(!release||!Array.isArray(release.assets))throw {code:'invalid-response'}
 const assets=release.assets.filter(asset=>asset?.name==='rafeeq.apk')
 if(assets.length!==1)throw {code:'invalid-response'}
 return requireMetricCount(assets[0].download_count)
}

// Sum rafeeq.apk downloads over releases published at or after cutMs. GitHub keeps one
// counter per release file, so downloads of an older release after launch cannot be split out.
export function apkDownloadsSince(releases,cutMs){
 if(!Array.isArray(releases))throw {code:'invalid-response'}
 let total=0
 for(const release of releases){
  const published=Date.parse(release?.published_at)
  if(!Number.isFinite(published))throw {code:'invalid-response'}
  if(published<cutMs)continue
  total+=latestApkDownloadCount(release)
 }
 return requireMetricCount(total)
}
