import test from 'node:test'
import assert from 'node:assert/strict'
import { readTafsirPage } from '../src/utils/tafsirPage.js'
const meta={ayahs:[{n:1,sura:1,t:'synthetic original',surah:'test'}]}
const payload={code:200,data:{ayahs:[{numberInSurah:1,surah:{number:1,name:'test'},text:'synthetic explanation'}]}}
test('tafsir keeps original verse identity and interpretation together',async()=>{
 const rows=await readTafsirPage({fetchMeta:()=>meta,fetchTafsir:()=>payload})
 assert.equal(rows[0].sura,1);assert.equal(rows[0].tafsir,'synthetic explanation')
})
test('tafsir rejects verse mismatch, empty response and absent original metadata',async()=>{
 for(const p of [{code:200,data:{ayahs:[]}},{...payload,data:{ayahs:[{...payload.data.ayahs[0],numberInSurah:2}]}}]) await assert.rejects(readTafsirPage({fetchMeta:()=>meta,fetchTafsir:()=>p}))
 await assert.rejects(readTafsirPage({fetchMeta:()=>null,fetchTafsir:()=>payload}))
})
test('held tafsir read settles at timeout and ignores late completion',async()=>{
 let finish;let succeeded=false
 const p=readTafsirPage({fetchMeta:()=>meta,fetchTafsir:()=>new Promise(r=>{finish=r}),timeoutMs:15}).then(()=>{succeeded=true})
 await assert.rejects(p,/timeout/);finish(payload);await new Promise(r=>setTimeout(r,10));assert.equal(succeeded,false)
})
test('cancelled tafsir response cannot complete as successful',async()=>{
 const c=new AbortController();c.abort()
 await assert.rejects(readTafsirPage({fetchMeta:()=>meta,fetchTafsir:()=>payload,signal:c.signal}),/cancelled/)
})
