import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
const source = name => readFileSync(new URL('../'+name, import.meta.url), 'utf8')
const evaluate = (s, result, args={}) => new Function(...Object.keys(args),s.replace(/^export /gm,'')+'\nreturn '+result)(...Object.values(args))
test('release cache survives requests and returns stale data after upstream failure; draft is not exposed',async()=>{
  const {createGithubReleases}=evaluate(source('server/_githubReleases.js'),'{createGithubReleases}')
  let now=1, calls=0, failed=false
  const read=createGithubReleases({now:()=>now,ttlMs:10,token:()=>'',fetcher:async()=>{calls++;return {ok:!failed,status:failed?503:200,json:async()=>[{tag_name:'v1.0.0',draft:false},{tag_name:'secret',draft:true}]}}})
  assert.deepEqual((await read()).releases.map(x=>x.tag_name),['v1.0.0'])
  await read();assert.equal(calls,1)
  now=20;failed=true
  assert.equal((await read()).stale,true)
  assert.equal(calls,3)
  const account=source('api/account.js')
  assert.ok(account.indexOf('const githubReleases = createGithubReleases')<account.indexOf('return async function handler(req, res)'))
})
test('cart request type chooser preserves queued entries',()=>{
  const content=source('src/admin/AdminAppContent.jsx')
  assert.match(content,/onChange=\{event => \{ void switchVariant\(event\.target\.value\) \}\}/)
  const start=content.indexOf('const switchVariant = async next')
  const end=content.indexOf('const set =',start)
  assert.doesNotMatch(content.slice(start,end),/setCart\(/)
})
test('campaign validates normalized channel before checking push reach; reviewed time visible',()=>{
  const content=source('src/AdminAudience.jsx')
  const body=content.slice(content.indexOf('const planSend='),content.indexOf('const send=async'))
  assert.ok(body.indexOf('const channel=announcementChannel')<body.indexOf("channel.push&&pushCountState"))
  assert.match(body,/const reach=channel\.push\?/)
  assert.match(body,/m\.scheduledFor\.trim\(\)&&!when\.ms/)
  assert.ok(content.indexOf('confirmation.scheduledForMs?at(')<content.indexOf("تفاصيل الإرسال"))
})
test('both website primary CTA fallbacks use shared gated download target',()=>{
  const site=source('src/site/SiteLanding.jsx')
  assert.equal((site.match(/: <DownloadLink \{\.\.\.download\} big \/>\}/g)||[]).length,2)
  assert.ok(site.indexOf('if (!uid) return')<site.indexOf('if (!downloadOnce'))
})
test('pack writes use explicit last-read preconditions, and read errors cannot become deletions',async()=>{
  const pack=source('server/_packs.js')
  const start=pack.indexOf('export function createFirestoreAccess(')
  const {createFirestoreAccess}=evaluate(pack.slice(start),'{createFirestoreAccess}',{fromFsDoc:x=>x,toFsDoc:x=>x,PACK_INDEX_PATH:'settings/packIndex'})
  const calls=[]
  const fetchImpl=async(url,options)=>{calls.push([url,options]);return {ok:true,status:200,json:async()=>({updateTime:'2026-12-25T00:00:00.000001Z'})}}
  const access=createFirestoreAccess({project_id:'fixture'},{fetchImpl,accessToken:'fixture'})
  const doc=await access.readDoc('settings/packIndex')
  assert.equal(doc.updateTime,'2026-12-25T00:00:00.000001Z')
  await access.writeDoc('settings/packIndex',{packs:{}},{updateTime:doc.updateTime})
  assert.equal(new URL(calls.at(-1)[0]).searchParams.get('currentDocument.updateTime'),doc.updateTime)
  await access.writeDoc('settings/packIndex',{packs:{}},{exists:false})
  assert.equal(new URL(calls.at(-1)[0]).searchParams.get('currentDocument.exists'),'false')
  const handler=pack.slice(pack.indexOf('export async function handlePublishPacks'),pack.indexOf('export function createFirestoreAccess'))
  assert.match(handler,/doc\.ok !== true && doc\.status !== 404/)
  assert.match(handler,/access\.writeDoc\(write\.path, write\.data, precondition\)/)
})
test('dashboard restores queue/release/events with account-scope and expiry and has older-page cursor',()=>{
  const home=source('src/admin/AdminOverview.jsx')
  assert.match(home,/overviewCacheFor\(overviewCache,cacheKey\)/)
  assert.match(home,/initialCache\?\.queueCounts/)
  assert.match(home,/initialCache\?\.androidRelease/)
  assert.match(home,/shouldAutoLoadOverview\(sourceBusy,autoBusy.current,autoLoadedAt\)/)
  assert.doesNotMatch(home,/rfq_overview_autoload_v1/)
  const suggestions=source('src/admin/AdminSuggestions.jsx')
  assert.match(suggestions,/startAfter\(page\.suggestion\)/)
  assert.match(suggestions,/startAfter\(page\.barcode\)/)
  assert.match(suggestions,/suggestions\.docs\.length>PAGE/)
})
