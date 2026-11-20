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
  const body={action:'submit_payment_proof',days:30,method:'InstaPay (EGP)',amount:39,payerAccount:'fixture',txRef:'R-12345',receiptData:'data:image/jpeg;base64,YQ=='}
  assert.equal((await call(promo,'one@example.test',{...body,method:'PayPal (USD)'})).code,409)
  const one=await call(promo,'one@example.test',body)
  const retry=await call(promo,'one@example.test',body)
  const two=await call(promo,'two@example.test',body)
  assert.equal(one.code,200,JSON.stringify(one));assert.equal(retry.data.duplicate,true);assert.equal(two.code,200)
  assert.equal((await get('paymentRequests/'+one.data.requestId)).receiptData,undefined)
  assert.equal((await get('paymentReceipts/'+one.data.requestId)).uid,'user_1')
  const approval=requestId=>({action:'admin_review_payment',requestId,decision:'activate',confirmedTransfer:true,verifiedReference:'R12345'})
  assert.equal((await call(promo,'reviewer@example.test',approval(one.data.requestId))).code,403)
  const renewed=await call(promo,owner,approval(one.data.requestId))
  assert.equal(renewed.code,200,JSON.stringify(renewed))
  assert.equal(renewed.data.expiresAt,'2099-01-31T00:00:00.000Z')
  assert.equal((await get('messages/payment_'+one.data.requestId)).targetTab,'profile')
  assert.equal((await call(promo,owner,approval(two.data.requestId))).code,409)
  assert.equal(await get('subscriptions/user_2'),null)
  const secondProof={...body,txRef:'R-67890'}
  const attempts=await Promise.all(['one@example.test','two@example.test'].map(email=>call(promo,email,secondProof)))
  assert.ok(attempts.every(attempt=>attempt.code===200))
  const reviewed=await Promise.all(attempts.map(attempt=>call(promo,owner,{...approval(attempt.data.requestId),verifiedReference:'R67890'})))
  assert.deepEqual(reviewed.map(attempt=>attempt.code).sort(),[200,409])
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

test('published card settings keep drafts private and community pause blocks direct mutations',async t=>{
  installBoundary(t)
  const fixture={id:'fixture',title:'Local card',body:'Fixture text',source:'https://example.test/source',palette:'sand'}
  const value={schemaVersion:1,templates:[{...fixture,published:true},{...fixture,id:'draft',published:false}]}
  assert.equal((await call(account,'reviewer@example.test',{action:'publish_settings',kind:'cardTemplates',value})).code,403)
  const published=await call(account,owner,{action:'publish_settings',kind:'cardTemplates',value})
  assert.equal(published.code,200,JSON.stringify(published))
  assert.deepEqual((await get('settings/cardTemplates')).templates.map(row=>row.id),['fixture'])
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
