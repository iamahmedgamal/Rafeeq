import test from 'node:test'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import { readFileSync } from 'node:fs'
const script=readFileSync('public/sw.js','utf8')
test('actual service worker never answers legal/deletion or build probes from a stale CacheStorage shell',()=>{
 const handlers={},origin='https://app.example.invalid'
 let reads=0,writes=0
 vm.runInNewContext(script,{self:{addEventListener:(k,fn)=>handlers[k]=fn},location:{origin},URL,caches:{open:async()=>({match:async()=>{reads++;return new Response('old')},put:async()=>{writes++}})},Response,fetch:async()=>{throw Error('offline')}})
 for(const path of ['/version.json','/build-info.json','/privacy','/privacy.html','/privacy-play','/privacy-play-en.html','/delete-account','/delete-account-play.html','/en/privacy','/en/privacy.html','/en/delete-account/','/en/delete-account.html','/api/account?action=android_release']){
  let result;handlers.fetch({request:new Request(origin+path),respondWith:r=>result=r})
  assert.equal(result,undefined,path+' must remain network-only')
 }
 assert.equal(reads,0);assert.equal(writes,0)
 let asset;handlers.fetch({request:new Request(origin+'/assets/app.js'),respondWith:r=>asset=r})
 assert.ok(asset instanceof Promise || typeof asset?.then==='function','normal app assets retain caching')
})
