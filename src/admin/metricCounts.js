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
