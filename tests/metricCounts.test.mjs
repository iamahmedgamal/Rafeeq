import test from'node:test'
import assert from'node:assert/strict'
import{requireMetricCount,latestApkDownloadCount,apkDownloadsSince}from'../src/admin/metricCounts.js'
import{readAdminSource}from'../src/admin/sourceStatus.js'
test('provider counters preserve confirmed zero and reject missing, negative, fractional and unsafe counts',async()=>{
 for(const value of[0,1,Number.MAX_SAFE_INTEGER])assert.equal(requireMetricCount(value),value)
 for(const value of[null,undefined,'0',-1,.5,NaN,Infinity,Number.MAX_SAFE_INTEGER+1,{},[]]){
  assert.throws(()=>requireMetricCount(value));assert.deepEqual(await readAdminSource(()=>requireMetricCount(value)),{state:'invalid',value:null})
 }
 assert.deepEqual(await readAdminSource(()=>requireMetricCount(0)),{state:'ready',value:0})
})
test('latest APK download count means one exact named asset, not malformed or ambiguous release payload',()=>{
 const asset=count=>({name:'rafeeq.apk',download_count:count})
 assert.equal(latestApkDownloadCount({assets:[{name:'other.apk',download_count:500},asset(0)]}),0)
 for(const release of[null,{}, {assets:[]},{assets:[null]},{assets:[asset(-1)]},{assets:[asset(1.2)]},{assets:[asset('3')]},{assets:[asset(1),asset(2)]}])assert.throws(()=>latestApkDownloadCount(release))
})
test('all server aggregate entry points use the strict counter boundary',async()=>{
 const{readFile}=await import('node:fs/promises')
 for(const file of['src/Admin.jsx','src/AdminHealth.jsx','src/admin/AdminOverview.jsx','src/admin/AdminProducts.jsx']){
  const text=await readFile(new URL('../'+file,import.meta.url),'utf8')
  const calls=[...text.matchAll(/\(await getCountFromServer\([^\n]+?\.data\(\)\.count/g)]
  assert.ok(calls.length,file)
  for(const call of calls)assert.equal(text.slice(call.index-19,call.index),'requireMetricCount(',file)
 }
})

{
 const rel=(at,n)=>({published_at:at,assets:[{name:'rafeeq.apk',download_count:n}]})
 const cut=Date.parse('2026-12-02T19:43:00Z')
 assert.equal(apkDownloadsSince([rel('2026-12-03T19:32:54Z',12),rel('2026-12-03T10:30:41Z',26),rel('2026-12-02T17:11:06Z',22),rel('2026-12-02T00:16:31Z',17)],cut),38)
 assert.equal(apkDownloadsSince([],cut),0)
 assert.throws(()=>apkDownloadsSince(null,cut))
 assert.throws(()=>apkDownloadsSince([{published_at:'x',assets:[]}],cut))
}
test('the APK download counter is called with the launch cutoff, not with all-time downloads',async()=>{
 const{readFile}=await import('node:fs/promises')
 const text=await readFile(new URL('../src/admin/AdminOverview.jsx',import.meta.url),'utf8')
 const calls=[...text.matchAll(/apkDownloadsSince\((?:[^()]|\([^()]*\))*\)/g)].map(m=>m[0])
 assert.ok(calls.length)
 for(const call of calls)assert.match(call,/,\s*LAUNCH_DOWNLOAD_CUTOFF_MS\)$/,call)
})
