import test from'node:test'
import assert from'node:assert/strict'
import{requireMetricCount,latestApkDownloadCount}from'../src/admin/metricCounts.js'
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
