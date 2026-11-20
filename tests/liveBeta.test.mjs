import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { publishedAndroidRelease } from '../server/_androidRelease.js'
import { checkForAppUpdate } from '../src/utils/updater.js'
import { cardsStudio, publicCardsStudio, STARTER_CARDS, studioCardCopy } from '../src/utils/cardsStudio.js'
import { codeFromBarcodeDetection, productBrowseKey, productBrowseKeys, productSearchKeys } from '../src/utils/products.js'
import { profileAssets } from '../src/utils/profileAssets.js'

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
  assert.equal(cardsStudio({schemaVersion:1,templates:STARTER_CARDS}).templates.length,5)
  assert.equal(publicCardsStudio(null).templates.length,5)
  assert.deepEqual(publicCardsStudio({schemaVersion:1,templates:[]}).templates,[])
  assert.equal(studioCardCopy(STARTER_CARDS[0]).title,'')
  assert.equal(cardsStudio({schemaVersion:1,templates:[{...STARTER_CARDS[0],kind:'unknown'}]}),null)
})

test('catalog facets index combined filters and scope campaign status to the current criteria',()=>{
  const record={name:'نموذج',aliases:['بديل مثال'],origin:'مصر',brand:'Brand',parent:'Parent',category:'drinks',campaign:'Campaign',classification:'listed',criteriaVersion:'rules-aa'}
  const keys=productBrowseKeys(record)
  const filters={category:'drinks',origin:'مصر',company:'PARENT',campaign:'Campaign',classification:'rules-aa:listed'}
  assert.ok(keys.includes(productBrowseKey(filters)))
  assert.ok(keys.includes(productBrowseKey({...filters,company:'brand'})))
  assert.ok(!keys.includes(productBrowseKey({...filters,classification:'rules-bb:listed'})))
  assert.ok(productSearchKeys(record).includes('بديل مثال'))
  assert.equal(codeFromBarcodeDetection({rawValue:'04252614',format:'upc_e'}),'00042100005264')
})

test('the original starter profile images meet the same validation as uploads',()=>{
  const data=(name,mime)=>`data:${mime};base64,`+readFileSync(new URL('../public/profile-starter/'+name,import.meta.url),'base64')
  const row={id:'studio_fixture',name:'Fixture',kind:'frame',access:'pro',enabled:false,motion:'pulse',image:data('mint-compass.png','image/png')}
  assert.equal(profileAssets({schemaVersion:1,assets:[row]}).assets[0].motion,'pulse')
  assert.equal(profileAssets({schemaVersion:1,assets:[{...row,motion:'untrusted'}]}),null)
  assert.ok(profileAssets({schemaVersion:1,assets:[{...row,kind:'avatar',image:data('nile-sail.jpg','image/jpeg')}]}))
  assert.ok(profileAssets({schemaVersion:1,assets:[{...row,kind:'background',motion:'',image:data('mint-horizon.jpg','image/jpeg')}]}))
})
