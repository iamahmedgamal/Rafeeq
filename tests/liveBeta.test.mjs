import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { publishedAndroidRelease } from '../server/_androidRelease.js'
import { checkForAppUpdate } from '../src/utils/updater.js'
import { cardsStudio, publicCardsStudio, STARTER_CARDS, studioCardCopy } from '../src/utils/cardsStudio.js'
import { codeFromBarcodeDetection, productBrowseKey, productBrowseKeys, productSearchKeys } from '../src/utils/products.js'
import { profileAssets } from '../src/utils/profileAssets.js'
import { cairoDay, dailyCardOn, dailyCardHistory, dailyCardReminders, normalizeDailyCards } from '../src/utils/dailyCards.js'
import { parseAppDeepLink } from '../src/utils/appDeepLinks.js'
import { productReviewBatch, PRODUCT_REVIEW_LEADS } from '../src/utils/productReviewBatch.js'
import { planAndroidRelease } from '../scripts/plan-android-release.mjs'

const url='https://github.com/iamahmedgamal/Rafeeq-eg/releases/download/v2.8.1/'
const signer='8bb2c35b779b56aa6c1957831ab12ed11aef40865dfeb79294f942cdb3d53c73'
const record={version:'2.8.1',build:281,packageName:'eg.rafeeq.app',signer,apkSha256:'a'.repeat(64)}
const assets=[
  {name:'rafeeq.apk',browser_download_url:url+'rafeeq.apk',state:'uploaded',size:10,digest:'sha256:'+record.apkSha256},
  {name:'android-release.json',browser_download_url:url+'android-release.json',state:'uploaded',size:500}
]

test('Android release plan advances from the published artifact and never reuses a build',()=>{
  assert.equal(planAndroidRelease({version:'2.8.0',build:280}).build,281)
  assert.deepEqual(planAndroidRelease({version:'2.8.1',build:281}),{version:'2.8.2',build:282,notes:'',baselineBuild:281,baselineVersion:'2.8.1'})
  assert.equal(planAndroidRelease({version:'2.9.10',build:400}).version,'2.9.11')
  assert.throws(()=>planAndroidRelease({version:'2.8.1',build:0}),/metadata/)
  // A deliberate move forward is allowed and is the only way to get a version other than patch+1.
  assert.equal(planAndroidRelease({version:'2.8.1',build:281},{},{version:'2.9.0'}).version,'2.9.0')
  // Nothing may plan backwards, and nothing may repeat the build that is already published.
  assert.throws(()=>planAndroidRelease({version:'2.8.1',build:281},{},{version:'2.8.0'}),/above the published/)
  assert.throws(()=>planAndroidRelease({version:'2.8.1',build:281},{},{build:281}),/above the published/)
})

test('published update requires a matching uploaded APK and verified release receipt',async()=>{
  const lookup=(release,manifest=record)=>link=>Promise.resolve(Response.json(link===url+'android-release.json'?manifest:release))
  const release={tag_name:'v2.8.1',assets,draft:false}
  assert.equal(await publishedAndroidRelease(lookup({...release,assets:[assets[0]]})),null)
  assert.equal(await publishedAndroidRelease(lookup(release,{...record,apkSha256:'0'.repeat(64)})),null)
  assert.equal(await publishedAndroidRelease(lookup(release,{...record,signer:'0'.repeat(64)})),null)
  assert.equal(await publishedAndroidRelease(lookup({...release,draft:true})),null)
  assert.deepEqual(await publishedAndroidRelease(lookup(release)),{...record,apkUrl:url+'rafeeq.apk',size:10})
})

test('an unfinalized public alias keeps serving the prior verified manifest',async()=>{
  const oldTag='v2.8.0'
  const oldUrl=url.replace('v2.8.1',oldTag)+'rafeeq.apk'
  const oldSha='abb11907ff9e7971ed9d600fd7941ca260d625a65d1f55cc1d766b68e5066ea5'
  const previous={tag_name:oldTag,assets:[{name:'rafeeq.apk',browser_download_url:oldUrl,state:'uploaded',size:10,digest:'sha256:'+oldSha}]}
  const pending={tag_name:'v2.8.1',assets:[assets[0]]}
  const found=await publishedAndroidRelease(link=>Promise.resolve(Response.json(link.endsWith('/latest')?pending:[pending,previous])))
  assert.equal(found.build,280)
  assert.equal(found.apkUrl,oldUrl)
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

test('updater rejects malformed published metadata with a visible validation failure, never offering its URL',async t=>{
 const saved=globalThis.window
 t.after(()=>{if(saved===undefined)delete globalThis.window;else globalThis.window=saved})
 globalThis.window={Capacitor:{Plugins:{App:{getInfo:async()=>({version:'2.8.0',build:280})}}}}
 const mock=t.mock.method(globalThis,'fetch',async()=>Response.json({...record,apkUrl:url+'rafeeq-not-the-pinned.apk'}))
 await assert.rejects(checkForAppUpdate(),error=>error?.code==='invalid_update_manifest')
 mock.mock.mockImplementation(async()=>Response.json({...record,apkSha256:'bad'}))
 await assert.rejects(checkForAppUpdate(),error=>error?.code==='invalid_update_manifest')
})

test('starter cards validate and an explicitly empty publication stays empty',()=>{
  assert.equal(cardsStudio({schemaVersion:1,templates:STARTER_CARDS}).templates.length,6)
  assert.equal(publicCardsStudio(null).templates.length,6)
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

test('daily cards change by Cairo date, honor a time-bounded pin and omit drafts',()=>{
  const draft={...STARTER_CARDS[0],id:'draft',published:false}
  const templates=[...STARTER_CARDS,draft]
  const today=cairoDay(Date.parse('2026-11-20T22:15:00Z'))
  assert.equal(today,'2026-11-21')
  const config={templates}
  const yesterday=new Date(Date.parse(today+'T00:00:00Z')-86400000).toISOString().slice(0,10)
  assert.notEqual(dailyCardOn(config,today).id,dailyCardOn(config,yesterday).id)
  // الأيام اللي فاتت بتيجي من السجل اللي بيتكتب فعلًا، مش حساب رجعي من الإعدادات الحالية.
  const storage={getItem:()=>null,setItem:()=>{}}
  assert.deepEqual(dailyCardHistory(today,{storage}),[])
  const daily={pin:'check-the-source',from:'2026-11-20',through:'2026-11-22',hour:12,interval:1,notices:true}
  assert.equal(dailyCardOn({templates,daily},today).id,'check-the-source')
  assert.equal(normalizeDailyCards({...daily,pin:'draft'},templates),null)
  assert.equal(normalizeDailyCards({...daily,through:'2026-12-31'},templates),null)
})

test('daily reminder is opt-in by configuration, skips quiet hours and routes to the actual card',()=>{
  const now=Date.parse('2026-11-20T07:00:00Z')
  const daily={notices:true,hour:12,interval:2}
  const config={daily,templates:STARTER_CARDS}
  const items=dailyCardReminders(config,now)
  assert.ok(items.length>0&&items.length<=4)
  assert.equal(new Set(items.map(item=>item.key)).size,items.length)
  assert.equal(items[0].at.toISOString().slice(11,16),'10:00')
  assert.equal(items[0].extra.cardId,dailyCardOn(config,items[0].key).id)
  assert.equal(dailyCardReminders(config,now,()=>true).length,0)
  assert.equal(dailyCardReminders({...config,daily:{...daily,notices:false}},now).length,0)
  assert.deepEqual(parseAppDeepLink('eg.rafeeq.app://open?tab=cards&card=check-the-source'),{targetTab:'cards',cardId:'check-the-source'})
})

test('product drafts accept bounded source leads and reject forged or duplicate input',()=>{
  assert.equal(productReviewBatch(PRODUCT_REVIEW_LEADS).length,4)
  assert.equal(productReviewBatch([PRODUCT_REVIEW_LEADS[0],PRODUCT_REVIEW_LEADS[0]]),null)
  assert.equal(productReviewBatch([{name:'Unsafe',source:'javascript:alert(1)'}]),null)
  assert.equal(productReviewBatch([{name:'Wrong checksum',source:'https://example.test',gtin:'1234567890123'}]),null)
})

test('no plan can reuse a build that was already published',()=>{for(const baseline of [{version:'2.10.8',build:300},{version:'2.10.9',build:301}]){const p=planAndroidRelease(baseline);assert.ok(p.build>baseline.build);assert.equal(p.version,baseline.version.replace(/\.(\d+)$/,(m,n)=>'.'+(Number(n)+1)))}})

// The numbers this used to pin (2.10.53 / 388) were the floor on the day it was written; pinning them made the test
// re-pin at every release and measure nothing between re-pins, and the released number is now the release gate's job
// (scripts/check-release-version.mjs). The contract here is that the plan carries the floor's own version and build and
// that the floor beats the immutable 304, which still fails if the floor ever drops or planAndroidRelease stops carrying it.
test('the plan clears every channel, not just the published build',()=>{const p=planAndroidRelease({version:'2.10.12',build:304},{maxBuild:305});assert.equal(p.version,'2.10.13');assert.equal(p.build,306);assert.ok(p.build>304)})
