import test from 'node:test'
import assert from 'node:assert/strict'
import { publishedAndroidRelease } from '../server/_androidRelease.js'
import { checkForAppUpdate } from '../src/utils/updater.js'
import { cardsStudio, publicCardsStudio, STARTER_CARDS } from '../src/utils/cardsStudio.js'

const url='https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.8.1/'
const signer='8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73'
const record={version:'2.8.1',build:281,packageName:'eg.rafeeq.app',signer,apkSha256:'a'.repeat(64)}
const assets=[
  {name:'rafeeq.apk',browser_download_url:url+'rafeeq.apk',state:'uploaded',size:10,digest:'sha256:'+record.apkSha256},
  {name:'android-release.json',browser_download_url:url+'android-release.json',state:'uploaded',size:500}
]

test('published update requires a matching uploaded APK and verified release receipt',async()=>{
  const lookup=(release,manifest=record)=>link=>Promise.resolve(Response.json(link===url+'android-release.json'?manifest:release))
  const release={tag_name:'v2.8.1',assets,draft:false}
  assert.equal(await publishedAndroidRelease(lookup({...release,assets:[assets[0]]})),null)
  assert.equal(await publishedAndroidRelease(lookup(release,{...record,apkSha256:'0'.repeat(64)})),null)
  assert.equal(await publishedAndroidRelease(lookup(release,{...record,signer:'0'.repeat(64)})),null)
  assert.equal(await publishedAndroidRelease(lookup({...release,draft:true})),null)
  assert.deepEqual(await publishedAndroidRelease(lookup(release)),{...record,apkUrl:url+'rafeeq.apk'})
})

test('updater reads the installed native build and ignores unverified website metadata',async t=>{
  const saved=globalThis.window
  t.after(()=>{if(saved===undefined)delete globalThis.window;else globalThis.window=saved})
  let installed=280
  globalThis.window={Capacitor:{Plugins:{App:{getInfo:async()=>({version:'2.8',build:String(installed)})}}}}
  const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({build:281,apkUrl:url+'rafeeq.apk'}))
  assert.equal(await checkForAppUpdate(),null)
  mock.mock.mockImplementation(async()=>Response.json({...record,apkUrl:url+'rafeeq.apk'}))
  assert.equal((await checkForAppUpdate()).build,281)
  installed=281
  assert.equal(await checkForAppUpdate(),null)
})

test('starter cards validate and an explicitly empty publication stays empty',()=>{
  assert.equal(cardsStudio({schemaVersion:1,templates:STARTER_CARDS}).templates.length,3)
  assert.equal(publicCardsStudio(null).templates.length,3)
  assert.deepEqual(publicCardsStudio({schemaVersion:1,templates:[]}).templates,[])
})
