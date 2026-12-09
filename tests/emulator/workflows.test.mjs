import assert from 'node:assert/strict'
import test from 'node:test'
import { generateKeyPairSync } from 'node:crypto'

const emulator = process.env.FIRESTORE_EMULATOR_HOST
if (!/^127\.0\.0\.1:\d{2,5}$/.test(emulator || '')) throw new Error('Use the loopback Firestore emulator for workflow tests.')
const project = 'rafeeq-workflow-test'
const owner = 'rafeeqapp.eg@gmail.com'
const client = globalThis.fetch
const root = `http://${emulator}/v1/projects/${project}/databases/(default)/documents`
const authHeaders = { Authorization:'Bearer owner','Content-Type':'application/json' }
process.env.FIREBASE_PROJECT_ID = project
process.env.FIREBASE_WEB_API_KEY = 'fixture'
process.env.FIREBASE_SERVICE_ACCOUNT = JSON.stringify({
  project_id:project, client_email:'fixture@example.test',
  private_key:generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})
})
const [{toFsDoc,fromFsDoc},{default:promo},{default:account},{default:community}] = await Promise.all([
  import('../../server/_firebaseAdmin.js'),import('../../api/promo.js'),import('../../api/account.js'),import('../../api/community.js')
])

const token = (email, age = 0) => 'fixture.' + Buffer.from(JSON.stringify({
  email, email_verified:true, aud:project, iss:`https://securetoken.google.com/${project}`, auth_time:Math.floor(Date.now()/1000)-age,
  firebase:{sign_in_provider:'google.com'}
})).toString('base64url') + '.isolated'
const userMap = new Map([[owner,'owner_id'],['reviewer@example.test','reviewer_id'],['one@example.test','user_1'],['two@example.test','user_2']])
const installBoundary = t => t.mock.method(globalThis,'fetch',async (url,opts={})=>{
  const parsed=new URL(url)
  if(parsed.hostname==='identitytoolkit.googleapis.com'){
    const assertion=JSON.parse(opts.body).idToken
    const claims=JSON.parse(Buffer.from(assertion.split('.')[1],'base64url'))
    const uid=userMap.get(claims.email)
    return Response.json({users:uid?[{localId:uid,email:claims.email,emailVerified:true,providerUserInfo:[{providerId:'google.com'}]}]:[]})
  }
  if(parsed.hostname==='oauth2.googleapis.com')return Response.json({access_token:'owner'})
  if(parsed.hostname==='firestore.googleapis.com'){
    assert.ok(parsed.pathname.includes('/projects/'+project+'/'))
    return client(`http://${emulator}${parsed.pathname}${parsed.search}`,{...opts,headers:authHeaders})
  }
  throw new Error('Unexpected external request in workflow test')
})
const call = async (handler, email, body, age = 0) => {
  const result = {}
  if(['catalog_publish','catalog_reject','catalog_rollback'].includes(body.action)&&body.expectedReview===undefined){const b=await get('catalogImports/'+body.batchId);if(b)body={...body,expectedReview:{kind:b.kind,stage:b.stage,at:b.at,entries:b.entries}}}
  await handler({method:'POST',headers:{authorization:'Bearer '+token(email,age)},body}, {
    setHeader(){},
    status(code){result.code=code;return this},
    json(value){result.data=value;return this}
  })
  return result
}
const write=async(path,value)=>{
  const response=await client(root+'/'+path,{method:'PATCH',headers:authHeaders,body:JSON.stringify({fields:toFsDoc(value)})})
  assert.ok(response.ok,await response.text())
}
const get=async path=>{
  const response=await client(root+'/'+path,{headers:authHeaders})
  if(response.status===404)return null
  assert.ok(response.ok)
  return fromFsDoc(await response.json())
}

const cleanup=await client(`http://${emulator}/emulator/v1/projects/${project}/databases/(default)/documents`,{method:'DELETE'})
assert.ok(cleanup.ok)

test('manual payment: protected receipt, owner-only approval, concurrent duplicate transfers and Pro renewal',async t=>{
  installBoundary(t)
  await write('settings/pricing',{showPlans:true,monthlyEgp:39,paypalEnabled:false})
  await write('admins/reviewer@example.test',{role:'admin',perms:{payments:true}})
  await write('subscriptions/user_1',{uid:'user_1',tier:'pro',status:'active',expiresAt:'2099-01-01T00:00:00.000Z'})
  const body={action:'submit_payment_proof',days:30,method:'InstaPay (EGP)',amount:39,payerAccount:'fixture',receiptData:'data:image/jpeg;base64,YQ==',submissionId:'attempt-user-one'}
  assert.equal((await call(promo,'one@example.test',{...body,method:'PayPal (USD)'})).code,409)
  const one=await call(promo,'one@example.test',body)
  const retry=await call(promo,'one@example.test',body)
  const two=await call(promo,'two@example.test',body)
  assert.equal(one.code,200,JSON.stringify(one));assert.equal(retry.data.duplicate,true);assert.equal(two.code,200)
  assert.equal((await get('paymentRequests/'+one.data.requestId)).receiptData,undefined)
  assert.equal((await get('paymentReceipts/'+one.data.requestId)).uid,'user_1')
  const approval=(requestId,ref='IPN-2026-0041')=>({action:'admin_review_payment',requestId,decision:'activate',confirmedTransfer:true,verifiedReference:ref})
  assert.equal((await call(promo,'reviewer@example.test',approval(one.data.requestId))).code,403)
  assert.equal((await call(promo,owner,approval(one.data.requestId,''))).code,400)
  const renewed=await call(promo,owner,approval(one.data.requestId))
  assert.equal(renewed.code,200,JSON.stringify(renewed))
  assert.equal(renewed.data.expiresAt,'2099-01-31T00:00:00.000Z')
  assert.equal((await get('messages/payment_'+one.data.requestId)).targetTab,'profile')
  assert.equal((await call(promo,owner,approval(two.data.requestId))).code,409)
  assert.equal(await get('subscriptions/user_2'),null)
  const secondProof={...body,receiptData:'data:image/jpeg;base64,Yg==',submissionId:'attempt-second-receipt'}
  const attempts=await Promise.all(['one@example.test','two@example.test'].map(email=>call(promo,email,secondProof)))
  assert.ok(attempts.every(attempt=>attempt.code===200))
  const reviewed=await Promise.all(attempts.map(attempt=>call(promo,owner,approval(attempt.data.requestId,'IPN-2026-0042'))))
  assert.deepEqual(reviewed.map(attempt=>attempt.code).sort(),[200,409])
})

test('the public product read handler lists sanitized published records and obeys both Live Control forms',async t=>{
  installBoundary(t)
  const load=async query=>{
    const result={}
    await account({method:'GET',headers:{},query:{action:'products_public',...query}}, {
      setHeader(){},status(code){result.code=code;return this},json(value){result.data=value;return this}
    })
    return result
  }
  const item={name:'منتج اختبار العرض',classification:'unknown',source:'https://example.test/label',verifiedAt:'2026-02-01'}
  await write('products/public_fixture',{...item,listed:true,privateNote:'internal',searchKeys:['منتج اختبار']})
  await write('products/private_fixture',{...item,listed:false,searchKeys:['منتج اختبار']})
  const result=await load({term:'منتج اختبار'})
  assert.equal(result.code,200,JSON.stringify(result))
  assert.deepEqual(result.data.rows.map(row=>row.id),['public_fixture'])
  assert.equal(result.data.rows[0].privateNote,undefined)
  await write('settings/liveControl',{states:{products:'maintenance'}})
  assert.equal((await load({})).code,403)
  await write('settings/liveControl',{states:{products:'active'}})
})

test('owner can review, publish and roll back sourced train stops without filling missing times',async t=>{
  installBoundary(t)
  const row={
    type:'train',no:'9901',line:'اختبار ← اختبار',source:'https://example.test/timetable',verifiedAt:'2026-02-01',
    stops:['بداية اختبار','وسط اختبار','نهاية اختبار'],
    stopTimes:[{station:'بداية اختبار',departure:'08:00'},{station:'وسط اختبار'},{station:'نهاية اختبار',arrival:'10:30'}]
  }
  const request={action:'catalog_preview',kind:'transit',rows:[row]}
  assert.equal((await call(account,'one@example.test',request)).code,403)
  const invalid={...row,stopTimes:[...row.stopTimes.slice(0,2),{station:'نهاية اختبار',arrival:'25:00'}]}
  assert.equal((await call(account,owner,{...request,rows:[invalid]})).data.rows[0].status,'invalid')
  const preview=await call(account,owner,request)
  assert.equal(preview.code,200)
  const [{id}]=preview.data.rows
  const batchId=preview.data.batchId
  assert.equal(await get('transitData/'+id),null)
  assert.equal((await call(account,owner,{action:'catalog_publish',kind:'transit',batchId,selected:[id]})).code,200)
  const published=await get('transitData/'+id)
  assert.equal(published.scheduleSource,row.source)
  assert.equal(published.scheduleVerifiedAt,row.verifiedAt)
  assert.deepEqual(published.stopTimes[1],{station:'وسط اختبار',arrival:'',departure:''})
  assert.equal((await call(account,owner,{action:'catalog_rollback',kind:'transit',batchId})).code,200)
  assert.equal(await get('transitData/'+id),null)
})

test('product publications and suggestions respect the published pause in real Firestore commits',async t=>{
  installBoundary(t)
  await write('settings/liveControl',{schemaVersion:1,cards:[{id:'products',state:'active'}],states:{products:'active'}})
  const value={name:'عينة اختبار',nameEn:'Fixture product',classification:'unknown',gtin:'036000291452',source:'https://example.test/source',verifiedAt:'2026-01-02'}
  assert.equal((await call(account,'one@example.test',{action:'product_publish',value,reviewed:true})).code,403)
  const suggestion=await call(account,'one@example.test',{action:'product_suggest',value})
  assert.equal(suggestion.code,200,JSON.stringify(suggestion))
  assert.equal((await call(account,'one@example.test',{action:'product_suggest',value})).code,409)
  const published=await call(account,owner,{action:'product_publish',value,reviewed:true})
  assert.equal(published.code,200,JSON.stringify(published))
  const product=await get('products/'+published.data.id)
  assert.equal(product.listed,true)
  assert.equal((await get('products/'+published.data.id+'/history/'+product.revision)).classification,'unknown')
  await write('settings/liveControl',{schemaVersion:1,cards:[{id:'products',state:'maintenance'}],states:{products:'maintenance'}})
  assert.equal((await call(account,owner,{action:'product_publish',value,reviewed:true})).code,409)
  assert.equal((await call(account,'two@example.test',{action:'product_suggest',value})).code,409)
})

test('Owner Export needs recent owner auth and audits an export against isolated Firestore',async t=>{
  installBoundary(t)
  await write('users/user_1',{name:'Local fixture',lastSeen:'2026-01-04'})
  const {createExportHandler}=await import('../../server/_customerExport.js')
  const exportRequest=createExportHandler({fetcher:(...args)=>fetch(...args)})
  const body={action:'customer_export',section:'payments',uid:'user_1'}
  assert.equal((await call(exportRequest,'reviewer@example.test',body)).code,403)
  assert.equal((await call(exportRequest,owner,body,601)).code,401)
  const exported=await call(exportRequest,owner,body)
  assert.equal(exported.code,200,JSON.stringify(exported))
  assert.ok(exported.data.id)
  assert.ok(exported.data.records.some(record=>record.id==='user_1'&&record.data.tier==='pro'))
  assert.ok(exported.data.records.every(record=>!Object.hasOwn(record.data,'receiptData')))
  const rows=await client(root+'/customerExportAudit',{headers:authHeaders}).then(response=>response.json())
  assert.ok(rows.documents.some(entry=>fromFsDoc(entry).exportId===exported.data.id))
})

test('product batch staging is atomic, staff only and leaves candidates unpublished',async t=>{
  installBoundary(t)
  const value=[{name:'Isolated batch fixture',source:'https://example.test/fixture',note:'Needs review only'}]
  const body={action:'product_stage_batch',value}
  assert.equal((await call(account,'one@example.test',body)).code,403)
  const first=await call(account,owner,body)
  assert.equal(first.code,200,JSON.stringify(first))
  assert.equal(first.data.staged,1)
  assert.equal((await call(account,owner,body)).code,409)
  const response=await client(root+'/radarQueue',{headers:authHeaders}).then(res=>res.json())
  const staged=response.documents.filter(row=>row.name.includes('/product_batch_')).map(fromFsDoc)
  assert.equal(staged.length,1)
  assert.equal(staged[0].status,'pending')
  assert.equal(staged[0].listed,undefined)
})

test('published card settings keep drafts private and community pause blocks direct mutations',async t=>{
  installBoundary(t)
  const fixture={id:'fixture',title:'Local card',body:'Fixture text',source:'https://example.test/source',palette:'sand'}
  const daily={pin:'fixture',from:'2026-11-20',through:'2026-11-22',hour:13,interval:2,notices:false}
  const value={schemaVersion:1,templates:[{...fixture,published:true},{...fixture,id:'draft',published:false}],daily}
  assert.equal((await call(account,'reviewer@example.test',{action:'publish_settings',kind:'cardTemplates',value})).code,403)
  const published=await call(account,owner,{action:'publish_settings',kind:'cardTemplates',value})
  assert.equal(published.code,200,JSON.stringify(published))
  assert.deepEqual((await get('settings/cardTemplates')).templates.map(row=>row.id),['fixture'])
  assert.deepEqual((await get('settings/cardTemplates')).daily,daily)
  assert.equal((await call(account,owner,{action:'publish_settings',kind:'cardTemplates',baseVersion:published.data.version,value:{...value,daily:{...daily,pin:'draft'}}})).code,400)
  assert.equal((await get('settings/cardTemplates/versions/'+published.data.version)).value.templates.length,2)
  assert.equal((await get('auditLog/'+published.data.version)).action,'publish_settings')
  await write('settings/liveControl',{schemaVersion:1,cards:[{id:'community',state:'hidden'}],states:{community:'hidden'}})
  assert.equal((await call(community,'one@example.test',{action:'create_post'})).code,403)
})

test('exclusive cosmetic grants require the owner and record a private entitlement and audit',async t=>{
  installBoundary(t)
  const body={action:'points_catalog_grant',uid:'user_1',kind:'avatar',target:'av_vip_1',days:30}
  assert.equal((await call(community,'reviewer@example.test',body)).code,403)
  const granted=await call(community,owner,body)
  assert.equal(granted.code,200,JSON.stringify(granted))
  const grants=await client(root+'/rewardGrants/user_1/items',{headers:authHeaders}).then(response=>response.json())
  assert.ok(grants.documents.some(entry=>fromFsDoc(entry).target==='av_vip_1'))
})

test('Avatar Studio publication keeps disabled assets private and restores an audited revision',async t=>{
  installBoundary(t)
  const header=Buffer.alloc(29)
  Buffer.from('89504e470d0a1a0a','hex').copy(header)
  header.write('IHDR',12)
  header.writeUInt32BE(160,16)
  header.writeUInt32BE(160,20)
  header[25]=6
  const frame={id:'studio_frame',name:'QA frame',kind:'frame',access:'pro',image:'data:image/png;base64,'+header.toString('base64'),enabled:true}
  const value={schemaVersion:1,assets:[frame,{...frame,id:'studio_disabled',enabled:false}]}
  const body={action:'publish_settings',kind:'profileAssets',value}
  assert.equal((await call(account,'reviewer@example.test',body)).code,403)
  const published=await call(account,owner,body)
  assert.equal(published.code,200,JSON.stringify(published))
  assert.deepEqual((await get('settings/profileAssets')).assets.map(asset=>asset.id),['studio_frame'])
  assert.equal((await get('settings/profileAssets/versions/'+published.data.version)).value.assets.length,2)
  const hidden=await call(account,owner,{...body,baseVersion:published.data.version,value:{schemaVersion:1,assets:[]}})
  assert.equal(hidden.code,200,JSON.stringify(hidden))
  const restored=await call(account,owner,{...body,baseVersion:hidden.data.version,version:published.data.version})
  assert.equal(restored.code,200,JSON.stringify(restored))
  assert.equal((await get('settings/profileAssets')).assets[0].id,'studio_frame')
  assert.equal((await get('auditLog/'+restored.data.version)).action,'restore_settings')
})

test('payment replenishment is tied to owner and round, and parallel retries share the original attachment', async t=>{
  installBoundary(t)
  await write('paymentRequests/PAY-reply',{uid:'user_1',status:'processing'})
  const ask={action:'admin_update_payment',requestId:'PAY-reply',status:'needs_info',reason:'مطلوب رقم من الإيصال'}
  assert.equal((await call(promo,'reviewer@example.test',ask)).code,200)
  const head=await get('paymentRequests/PAY-reply')
  const body={action:'reply_payment_request',requestId:'PAY-reply',round:head.infoRequestId,text:'Fixture reply',attachment:'data:image/jpeg;base64,YQ=='}
  assert.equal((await call(promo,'two@example.test',body)).code,404)
  assert.equal((await call(promo,'one@example.test',{...body,round:'wrong'})).code,409)
  const deliveries=await Promise.all([call(promo,'one@example.test',body),call(promo,'one@example.test',body)])
  assert.deepEqual(deliveries.map(row=>row.code),[200,200])
  assert.equal(deliveries.filter(row=>row.data.duplicate).length,1)
  const result=await get('paymentRequests/PAY-reply')
  assert.equal(result.status,'processing')
  assert.equal(result.replies.length,1)
  assert.equal(result.replies[0].attachment,undefined)
  assert.equal((await get('paymentReceipts/'+result.replies[0].attachmentId)).data,body.attachment)
  assert.equal((await call(promo,'one@example.test',{...body,text:'different'})).code,409)
})

test('leaderboard considers eligible ranks beyond the first 100 and keeps continuation private',async t=>{
  installBoundary(t)
  const prefix=`projects/${project}/databases/(default)/documents`
  const rows=Array.from({length:105},(_,i)=>({uid:'board_'+i,reputationXp:300-i}))
  const response=await client(root+':commit',{method:'POST',headers:authHeaders,body:JSON.stringify({
    writes:rows.map(row=>({update:{name:`${prefix}/pointsBalances/${row.uid}`,fields:toFsDoc(row)}}))
  })})
  assert.ok(response.ok)
  for(const id of ['board_0','board_101','board_104']){
    await write('leaderboardPreferences/'+id,{visible:true})
    await write('communityProfiles/'+id,{username:id})
  }
  await write('communityModeration/board_0',{mode:'ban'})
  const first=await call(community,'one@example.test',{action:'points_board',period:'all'})
  assert.equal(first.code,200,JSON.stringify(first))
  assert.deepEqual(first.data.rows,[])
  assert.ok(first.data.next)
  assert.ok(!first.data.next.includes('board_99'))
  const other=await call(community,'two@example.test',{action:'points_board',period:'all',cursor:first.data.next})
  assert.equal(other.code,400)
  const next=await call(community,'one@example.test',{action:'points_board',period:'all',cursor:first.data.next})
  assert.equal(next.code,200,JSON.stringify(next))
  assert.deepEqual(next.data.rows,[{name:'board_101',xp:199},{name:'board_104',xp:196}])
  assert.equal(next.data.next,null)
})

test('legacy product is indexed, and new criteria require evidence and a current revision',async t=>{
  installBoundary(t)
  const {productSearchText,currentProductClassification}=await import('../../src/utils/products.js')
  await write('settings/liveControl',{schemaVersion:1,cards:[],states:{}})
  await write('products/zz_legacy',{name:'الحليب الطازَج',nameEn:'Fresh Milk',listed:true})
  const reindex=await call(account,owner,{action:'product_reindex'})
  assert.equal(reindex.code,200,JSON.stringify(reindex))
  assert.ok((await get('products/zz_legacy')).searchKeys.includes(productSearchText('طازج')))
  const publication=await call(account,owner,{action:'publish_settings',kind:'productCriteria',value:{required:['campaign','ownership']}})
  assert.equal(publication.code,200,JSON.stringify(publication))
  const criteria=await get('settings/productCriteria')
  const product={name:'منتج اختبار',source:'https://example.test/product',verifiedAt:'2026-02-01',classification:'listed',campaign:'Fixture',reason:'Reviewed reference',campaignSource:'https://example.test/campaign'}
  const publish={action:'product_publish',reviewed:true,value:product}
  assert.equal((await call(account,owner,publish)).code,409)
  assert.equal((await call(account,owner,{...publish,criteriaVersion:publication.data.version})).code,400)
  const completed=await call(account,owner,{...publish,criteriaVersion:publication.data.version,value:{...product,evidence:{ownership:{reason:'Recorded owner',source:'https://example.test/ownership',date:'2026-02-01'}}}})
  assert.equal(completed.code,200,JSON.stringify(completed))
  const reviewed=await get('products/'+completed.data.id)
  assert.equal(currentProductClassification(reviewed,criteria),'listed')
  assert.equal(currentProductClassification(reviewed,{...criteria,version:'new'}),'unknown')
})

test('an owner can grant one verified renewal grace; paid expiry and customer data stay in place',async t=>{
  installBoundary(t)
  const expiry=new Date(Date.now()-3600_000).toISOString()
  await write('subscriptions/user_2',{uid:'user_2',tier:'pro',status:'active',expiresAt:expiry})
  await write('paymentRequests/PAY-grace',{uid:'user_2',status:'processing',method:'InstaPay (EGP)',amount:39,txRef:'GRACE322'})
  const body={action:'admin_grant_renewal_grace',requestId:'PAY-grace',verifiedReference:'GRACE322',confirmedTransfer:true}
  assert.equal((await call(promo,'reviewer@example.test',body)).code,403)
  assert.equal((await call(promo,owner,{...body,confirmedTransfer:false})).code,400)
  const granted=await call(promo,owner,body)
  assert.equal(granted.code,200,JSON.stringify(granted))
  assert.equal((await call(promo,owner,body)).code,409)
  const result=await get('subscriptions/user_2')
  assert.equal(result.expiresAt,expiry)
  assert.equal(result.graceUntil,granted.data.graceUntil)
  assert.equal((await get('paymentRequests/PAY-grace')).status,'processing')
  const {computeSubscriptionStatus}=await import('../../src/utils/proLogic.js')
  assert.equal(computeSubscriptionStatus(result).inRenewalGrace,true)
  assert.equal(computeSubscriptionStatus(result,Date.parse(result.graceUntil)).isPro,false)
  const rejected=await call(promo,owner,{action:'admin_review_payment',requestId:'PAY-grace',decision:'reject'})
  assert.equal(rejected.code,200,JSON.stringify(rejected))
  const revoked=await get('subscriptions/user_2')
  assert.equal(revoked.expiresAt,expiry)
  assert.equal(revoked.graceUntil,'')
  assert.equal(computeSubscriptionStatus(revoked).isPro,false)
  assert.equal((await call(promo,owner,body)).code,409)
})

test('school import validates coordinates as a pair and stores the reviewed location',async t=>{
  installBoundary(t)
  const row={name:'مدرسة اختبار',gov:'القاهرة',address:'عنوان اختبار',phone:'0200000000',
    lat:'30.05',lng:31.23,source:'https://example.test/school',verifiedAt:'2026-02-01'}
  const request={action:'catalog_preview',kind:'schools',rows:[row]}
  const bad=await call(account,owner,{...request,rows:[{...row,lng:undefined},{...row,lat:0}]})
  assert.deepEqual(bad.data.rows.map(item=>item.status),['invalid','invalid'])
  const preview=await call(account,owner,request)
  const [{id}]=preview.data.rows
  assert.ok(id)
  const published=await call(account,owner,{action:'catalog_publish',kind:'schools',batchId:preview.data.batchId,selected:[id]})
  assert.equal(published.code,200)
  const school=await get('schoolsCatalog/'+id)
  assert.equal(school.lat,30.05)
  assert.equal(school.lng,31.23)
  assert.equal(school.address,row.address)
})


test('reviewed collective route correction publishes with exact revision then rolls back without touching other rows',async t=>{
  installBoundary(t)
  const row={type:'bus',no:'نقل جماعي 49',targetNo:'نقل جماعي 49',route:'زنين – الدقي – التحرير',source:'https://www.cairo.gov.eg/media/m4iicmrn/nakl_gama3y.pdf',verifiedAt:'2026-11-22',sourceDocumentDate:'2026-03-12'}
  const request={action:'catalog_preview',kind:'transit',rows:[row]}
  assert.equal((await call(account,'one@example.test',request)).code,403)
  const older=await call(account,owner,{...request,rows:[{...row,sourceDocumentDate:'2026-03-11'}]})
  assert.equal(older.data.rows[0].status,'older')
  assert.equal(older.data.batchId,'')
  const invalid=await call(account,owner,{...request,rows:[{...row,fare:'25'}]})
  assert.equal(invalid.data.rows[0].status,'invalid')
  const alias=await call(account,owner,{...request,rows:[{...row,id:'same_route_different_id'}]})
  assert.equal(alias.data.rows[0].status,'invalid')
  assert.equal(alias.data.batchId,'')
  const preview=await call(account,owner,request),id=preview.data.rows[0].id,batchId=preview.data.batchId
  assert.equal(preview.code,200)
  assert.ok(preview.data.rows[0].bundledPrevious.route.includes('زنين'))
  assert.equal(preview.data.rows[0].bundledPrevious.no,row.targetNo)
  assert.deepEqual(preview.data.rows[0].previous,{})
  assert.equal(await get('transitData/'+id),null)
  assert.equal((await call(account,owner,{action:'catalog_publish',kind:'transit',batchId,selected:[id]})).code,200)
  const value=await get('transitData/'+id)
  assert.equal(value.targetNo,row.targetNo)
  assert.equal(value.sourceDocumentDate,'2026-03-12')
  assert.equal(value.fare,undefined)
  assert.equal(value.fareVerifiedAt,undefined)
  const {mergeBusCatalog}=await import('../../src/utils/busCatalog.js')
  const original=[{no:row.no,route:'original',fare:'historic'},{no:'M7',route:'unrelated'}]
  const rendered=mergeBusCatalog(original,[{id,...value}])
  assert.equal(rendered.length,2);assert.equal(rendered[0].route,row.route);assert.equal(rendered[1].route,'unrelated')
  assert.equal((await call(account,owner,{action:'catalog_publish',kind:'transit',batchId,selected:[id]})).code,409)
  assert.equal((await call(account,owner,{action:'catalog_rollback',kind:'transit',batchId})).code,200)
  assert.equal(await get('transitData/'+id),null)
  assert.equal(mergeBusCatalog(original,[])[0].route,'original')
})


test('catalog decisions fence the exact reviewed batch, reject foreign selection and keep atomic outcome',async t=>{
 installBoundary(t)
 const preview=await call(account,owner,{action:'catalog_preview',kind:'schools',rows:[{name:'R300 Fictional school',gov:'القاهرة',source:'https://example.test/r300',verifiedAt:'2026-02-01'}]})
 assert.equal(preview.code,200)
 const batchId=preview.data.batchId,id=preview.data.rows[0].id,expectedReview=preview.data.review
 const request={action:'catalog_publish',kind:'schools',batchId,selected:[id],expectedReview}
 assert.equal((await call(account,owner,{...request,expectedReview:null})).code,409)
 assert.equal((await call(account,owner,{...request,selected:['foreign']})).code,400)
 assert.equal((await call(account,owner,{...request,selected:[id,id]})).code,400)
 const batch=await get('catalogImports/'+batchId)
 const changed={...batch,entries:batch.entries.map(row=>({...row,value:{...row.value,name:'Changed unseen'}}))}
 await write('catalogImports/'+batchId,changed)
 assert.equal((await call(account,owner,request)).code,409)
 assert.equal(await get('schoolsCatalog/'+id),null)
 await write('catalogImports/'+batchId,batch)
 const results=await Promise.all([call(account,owner,request),call(account,owner,request)])
 assert.deepEqual(results.map(r=>r.code).sort(),[200,409])
 const published=await get('catalogImports/'+batchId)
 const rollback={action:'catalog_rollback',kind:'schools',batchId,expectedReview:{kind:published.kind,stage:published.stage,at:published.at,entries:published.entries}}
 await write('catalogImports/'+batchId,{...published,at:'2026-11-24T23:00:00Z'})
 assert.equal((await call(account,owner,rollback)).code,409)
 assert.equal((await get('schoolsCatalog/'+id)).name,'R300 Fictional school')
 await write('catalogImports/'+batchId,published)
 assert.equal((await call(account,owner,rollback)).code,200)
 assert.equal(await get('schoolsCatalog/'+id),null)
})

test('catalog rejection fences reviewed entries and leaves targets absent',async t=>{
 installBoundary(t)
 const preview=await call(account,owner,{action:'catalog_preview',kind:'schools',rows:[{name:'R300 Rejected',gov:'القاهرة',source:'https://example.test/reject',verifiedAt:'2026-02-01'}]})
 const batchId=preview.data.batchId,id=preview.data.rows[0].id,expectedReview=preview.data.review
 const request={action:'catalog_reject',kind:'schools',batchId,expectedReview}
 assert.equal((await call(account,owner,{...request,expectedReview:{...expectedReview,at:'2026-01-01T00:00:00Z'}})).code,409)
 assert.equal((await get('catalogImports/'+batchId)).stage,'review')
 assert.equal((await call(account,owner,request)).code,200)
 assert.equal((await get('catalogImports/'+batchId)).stage,'rejected')
 assert.equal(await get('schoolsCatalog/'+id),null)
})


const catalogKindsR302={
 intercity:{collection:'intercityData',row:{company:'Fictional carrier',route:'Fictional A to B',from:'Fictional A',to:'Fictional B',duration:'source text'}},
 schools:{collection:'schoolsCatalog',row:{name:'Fictional school',gov:'القاهرة',address:'Fictional address'}},
 transit:{collection:'transitData',row:{type:'bus',no:'Fictional 302',route:'Fictional route'}},
 services:{collection:'services',row:{name:'Fictional service',docs:['Fictional document'],steps:['Fictional step'],fees:[{label:'Fictional fee',price:'Unconfirmed text'}]}},
 guides:{collection:'familyGuides',row:{type:'qa',q:'Fictional question',a:'Fictional answer'}},
 products:{collection:'products',row:{name:'Fictional product',brand:'Fictional brand',parent:'Fictional parent',classification:'unknown',alternatives:[{name:'Fictional alternative',source:'https://example.test/alternative'}]}}
}
for(const [kind,fixture]of Object.entries(catalogKindsR302))test('catalog '+kind+' selected subset retains unrelated fields and exact rollback restores absence',async t=>{
 installBoundary(t)
 const first='r302_'+kind+'_first',second='r302_'+kind+'_second'
 const old={...fixture.row,source:'https://example.test/old',verifiedAt:'2025-01-01',unexposed:{keep:'private existing metadata'},updatedAt:'old-update',catalogBatch:'older-batch'}
 await write(fixture.collection+'/'+first,old)
 const rows=[{...fixture.row,id:first,source:'https://example.test/new',verifiedAt:'2026-02-01'},{...fixture.row,id:second,source:'https://example.test/new',verifiedAt:'2026-02-01'}]
 const preview=await call(account,owner,{action:'catalog_preview',kind,rows})
 assert.equal(preview.code,200);assert.deepEqual(preview.data.rows.map(r=>r.status),['changed','new'])
 const batchId=preview.data.batchId,request={action:'catalog_publish',kind,batchId,selected:[first],expectedReview:preview.data.review}
 const result=await call(account,owner,request);assert.equal(result.code,200);assert.equal(result.data.count,1)
 const current=await get(fixture.collection+'/'+first);assert.equal(current.source,rows[0].source);assert.deepEqual(current.unexposed,old.unexposed);assert.equal(await get(fixture.collection+'/'+second),null)
 const batch=await get('catalogImports/'+batchId);assert.equal(batch.entries.length,1);assert.equal(batch.entries[0].id,first)
 assert.equal((await call(account,owner,request)).code,409)
 assert.equal((await call(account,owner,{action:'catalog_rollback',kind,batchId})).code,200)
 assert.deepEqual(await get(fixture.collection+'/'+first),old);assert.equal(await get(fixture.collection+'/'+second),null)
})

test('catalog service publication rejects stale target and commit failure leaves target batch and audit unchanged',async t=>{
 const id='r302_atomic_service',row={id,name:'Fictional atomic service',source:'https://example.test/atomic',verifiedAt:'2026-02-01'}
 installBoundary(t)
 const preview=await call(account,owner,{action:'catalog_preview',kind:'services',rows:[row]})
 const batchId=preview.data.batchId,request={action:'catalog_publish',kind:'services',batchId,selected:[id],expectedReview:preview.data.review}
 await write('services/'+id,{name:'Different concurrent service'})
 assert.equal((await call(account,owner,request)).code,409)
 assert.equal((await get('catalogImports/'+batchId)).stage,'review');assert.equal((await get('services/'+id)).name,'Different concurrent service')
 const secondId='r302_failed_service',second=await call(account,owner,{action:'catalog_preview',kind:'services',rows:[{...row,id:secondId}]})
 const secondBatch=second.data.batchId,baseFetch=globalThis.fetch
 let attemptedWrites
 t.mock.method(globalThis,'fetch',async(url,opts)=>{if(String(url).startsWith('https://firestore.googleapis.com/')&&String(url).endsWith(':commit')){attemptedWrites=JSON.parse(opts.body).writes;return Response.json({error:'synthetic commit failure'},{status:503})}return baseFetch(url,opts)})
 assert.equal((await call(account,owner,{action:'catalog_publish',kind:'services',batchId:secondBatch,selected:[secondId],expectedReview:second.data.review})).code,409)
 assert.equal(attemptedWrites.length,3);assert(attemptedWrites.some(w=>w.update.name.includes('/auditLog/')))
 assert.equal(await get('services/'+secondId),null);assert.equal((await get('catalogImports/'+secondBatch)).stage,'review')
})

test('catalog service source safety previews exact keys and invalidation then restores original evidence',async t=>{
 installBoundary(t)
 const id='r303_service',old={name:'Fictional R303 service',docs:['Keep','Old'],documentKeys:['keep-key','old-key'],fees:[{label:'Fee',price:'10',state:'current',privateHint:'keep'}],checkedFields:['docs','fees','current-tariff'],unresolvedFields:['existing'],checkedAt:'2026-02-01',sourceUrl:'https://example.gov.eg/original',source:'Old source',extra:'retained'}
 await write('services/'+id,old)
 const p=await call(account,owner,{action:'catalog_preview',kind:'services',rows:[{id,name:old.name,docs:['Keep','New'],fees:[{label:'Fee',price:'20'}],source:'https://example.test/manual',verifiedAt:'2026-02-01'}]})
 assert.equal(p.code,200)
 const v=p.data.rows[0].value
 assert.deepEqual(v.checkedFields,[]);assert(v.unresolvedFields.includes('current-tariff'));assert.equal(v.documentKeys[0],'keep-key');assert.notEqual(v.documentKeys[1],'old-key');assert.equal(v.fees[0].state,'unconfirmed');assert.equal(v.contentEdit.verification,'unconfirmed')
 assert.equal((await call(account,owner,{action:'catalog_publish',kind:'services',batchId:p.data.batchId,selected:[id],expectedReview:p.data.review})).code,200)
 const saved=await get('services/'+id)
 assert.equal(saved.extra,'retained');assert.equal(saved.checkedAt,old.checkedAt);assert.equal(saved.fees[0].privateHint,'keep');assert.deepEqual(saved.checkedFields,[]);assert.deepEqual(saved.documentKeys,v.documentKeys)
 const repeated=await call(account,owner,{action:'catalog_preview',kind:'services',rows:[{id,name:old.name,docs:['Keep','New'],fees:[{label:'Fee',price:'20'}],source:'https://example.test/manual',verifiedAt:'2026-02-01'}]});assert.equal(repeated.code,200);assert.equal(repeated.data.rows[0].status,'same');assert.equal(repeated.data.batchId,'')
 assert.equal((await call(account,owner,{action:'catalog_rollback',kind:'services',batchId:p.data.batchId})).code,200)
 assert.deepEqual(await get('services/'+id),old)
})

test('school catalog import invalidates changed field evidence and exact rollback restores prior verification',async t=>{
 installBoundary(t)
 const id='r308_school',old={name:'Fictional school308',gov:'القاهرة',address:'Old address',phone:'123',coordinatesVerified:true,fieldSources:{address:{url:'https://example.gov.eg/old',checkedAt:'2026-02-01'},phone:{url:'https://example.gov.eg/phone',checkedAt:'2026-02-01'}},extra:'keep'}
 await write('schoolsCatalog/'+id,old)
 const p=await call(account,owner,{action:'catalog_preview',kind:'schools',rows:[{id,name:old.name,gov:old.gov,address:'New address',source:'https://example.test/manual',verifiedAt:'2026-03-01'}]});assert.equal(p.code,200)
 const value=p.data.rows[0].value;assert.equal(value.fieldSources.address,undefined);assert.equal(value.coordinatesVerified,false);assert.equal(value.schoolEdit.verification,'unconfirmed')
 assert.equal((await call(account,owner,{action:'catalog_publish',kind:'schools',batchId:p.data.batchId,selected:[id],expectedReview:p.data.review})).code,200)
 const current=await get('schoolsCatalog/'+id);assert.deepEqual(current.fieldSources.phone,old.fieldSources.phone);assert.equal(current.address,'New address');assert.equal(current.extra,'keep')
 assert.equal((await call(account,owner,{action:'catalog_rollback',kind:'schools',batchId:p.data.batchId})).code,200);assert.deepEqual(await get('schoolsCatalog/'+id),old)
})

test('intercity import invalidates inherited schedule and fare checks, rollback restores exact prior fields',async t=>{
 installBoundary(t)
 const id='r310_intercity',old={company:'Fictional carrier',route:'Old route',from:'A',to:'B',schedule:'Old timetable',fare:'100',fareVerifiedAt:'2026-02-01',scheduleVerifiedAt:'2026-02-01',extra:'keep'}
 await write('intercityData/'+id,old)
 const p=await call(account,owner,{action:'catalog_preview',kind:'intercity',rows:[{id,company:old.company,route:'New route',from:'A',to:'B',source:'https://example.test/manual',verifiedAt:'2026-03-01'}]});assert.equal(p.code,200)
 const value=p.data.rows[0].value;assert.equal(value.fareVerifiedAt,null);assert.equal(value.scheduleVerifiedAt,null);assert.deepEqual(value.contentEdit.fields,['route'])
 assert.equal((await call(account,owner,{action:'catalog_publish',kind:'intercity',batchId:p.data.batchId,selected:[id],expectedReview:p.data.review})).code,200)
 const current=await get('intercityData/'+id);assert.equal(current.scheduleVerifiedAt,null);assert.equal(current.fareVerifiedAt,null);assert.equal(current.fare,'100');assert.equal(current.schedule,'Old timetable');assert.equal(current.extra,'keep');assert.equal(current.contentEdit.verification,'unconfirmed')
 const repeated=await call(account,owner,{action:'catalog_preview',kind:'intercity',rows:[{id,company:old.company,route:'New route',from:'A',to:'B',source:'https://example.test/manual',verifiedAt:'2026-03-01'}]});assert.equal(repeated.data.batchId,'')
 assert.equal((await call(account,owner,{action:'catalog_rollback',kind:'intercity',batchId:p.data.batchId})).code,200);assert.deepEqual(await get('intercityData/'+id),old)
})

test('train import clears inherited schedule and price checks, exact rollback restores original markers',async t=>{
 installBoundary(t)
 const id='r311_train',old={type:'train',no:'9999',line:'Fictional A to B',dep:'10:00',arr:'11:00',stops:['A','B'],price:'100',scheduleVerifiedAt:'2026-02-01',priceVerifiedAt:'2026-02-01',fareVerifiedAt:'2026-02-01',extra:'keep'}
 await write('transitData/'+id,old)
 const p=await call(account,owner,{action:'catalog_preview',kind:'transit',rows:[{id,type:'train',no:old.no,line:old.line,dep:'12:00',source:'https://example.test/manual',verifiedAt:'2026-03-01'}]});assert.equal(p.code,200)
 const value=p.data.rows[0].value;assert.equal(value.scheduleVerifiedAt,null);assert.equal(value.priceVerifiedAt,null);assert.equal(value.currentOperationConfirmed,false)
 assert.equal((await call(account,owner,{action:'catalog_publish',kind:'transit',batchId:p.data.batchId,selected:[id],expectedReview:p.data.review})).code,200)
 const current=await get('transitData/'+id);assert.equal(current.dep,'12:00');assert.equal(current.scheduleVerifiedAt,null);assert.equal(current.priceVerifiedAt,null);assert.deepEqual(current.stops,old.stops);assert.equal(current.extra,'keep')
 assert.equal((await call(account,owner,{action:'catalog_rollback',kind:'transit',batchId:p.data.batchId})).code,200);assert.deepEqual(await get('transitData/'+id),old)
})

test('guide import replaces stale editor source and rollback restores exact old attribution',async t=>{
 installBoundary(t)
 const id='r312_guide',old={type:'qa',q:'Fictional question',a:'Old nonclinical text',age:'Family',extra:'keep',contentEdit:{sourceUrl:'https://example.test/old',sourceDate:'2026-01-01',fields:['a'],verification:'unconfirmed'}}
 await write('familyGuides/'+id,old)
 const p=await call(account,owner,{action:'catalog_preview',kind:'guides',rows:[{id,type:'qa',q:old.q,a:'New nonclinical text',source:'https://example.test/new',verifiedAt:'2026-03-01'}]});assert.equal(p.code,200)
 assert.equal(p.data.rows[0].value.contentEdit.sourceUrl,'https://example.test/new')
 assert.equal((await call(account,owner,{action:'catalog_publish',kind:'guides',batchId:p.data.batchId,selected:[id],expectedReview:p.data.review})).code,200)
 const current=await get('familyGuides/'+id);assert.equal(current.a,'New nonclinical text');assert.equal(current.age,'Family');assert.equal(current.extra,'keep');assert.equal(current.contentEdit.sourceUrl,'https://example.test/new')
 assert.equal((await call(account,owner,{action:'catalog_rollback',kind:'guides',batchId:p.data.batchId})).code,200);assert.deepEqual(await get('familyGuides/'+id),old)
})

test('ordinary bus import replaces stale editor attribution, clears fare check and restores exact snapshot on rollback',async t=>{
 installBoundary(t)
 const id='r313_bus',old={type:'bus',no:'Fictional bus313',route:'Old route',fare:'100',fareVerifiedAt:'2026-02-01',scheduleVerifiedAt:'2026-02-01',extra:'keep',contentEdit:{sourceUrl:'https://example.test/old',sourceDate:'2026-01-01',fields:['route'],verification:'unconfirmed'}}
 await write('transitData/'+id,old)
 const p=await call(account,owner,{action:'catalog_preview',kind:'transit',rows:[{id,type:'bus',no:old.no,route:'New route',source:'https://example.test/new',verifiedAt:'2026-03-01'}]});assert.equal(p.code,200)
 assert.equal((await call(account,owner,{action:'catalog_publish',kind:'transit',batchId:p.data.batchId,selected:[id],expectedReview:p.data.review})).code,200)
 const current=await get('transitData/'+id);assert.equal(current.fareVerifiedAt,null);assert.equal(current.fare,'100');assert.equal(current.extra,'keep');assert.equal(current.contentEdit.sourceUrl,'https://example.test/new')
 assert.equal((await call(account,owner,{action:'catalog_rollback',kind:'transit',batchId:p.data.batchId})).code,200);assert.deepEqual(await get('transitData/'+id),old)
})
