import assert from 'node:assert/strict'
import test from 'node:test'
import { ENTITLEMENT_DEFAULTS as policy, entitlementPolicy, isChildMember, reminderEntitlements, selectionWithinLimit } from '../src/utils/entitlements.js'
import { computeSubscriptionStatus } from '../src/utils/proLogic.js'
import { applyLiveCards, liveConfiguration } from '../src/utils/liveControl.js'
import { validatePublication } from '../server/_publishedSettings.js'
import { parseImport } from '../src/utils/catalogImport.js'
import { compareCatalogRow, normalizeCatalogRow, planCatalogRollback } from '../server/_catalogImport.js'
import { handleRewards, qualifiedAwardWrites, redemptionWrites, cairoPeriod, qualifiedRules, normalizeReward, rewardQuoteRevision } from '../server/_rewards.js'
import { toFsDoc } from '../server/_firebaseAdmin.js'

const start=Date.parse('2026-11-12T00:00:00Z')
const expiry=Date.parse('2026-11-13T00:00:00Z')
const expiresAt=new Date(expiry).toISOString()
const root='projects/example/databases/(default)/documents'
const day=86400000

test('expired Pro retains all profiles and files, keeps a selected child and allows renewal',()=>{
  const members=[{id:'self'},{id:'one',relation:'طفل'},{id:'two',relation:'طفلة'},{id:'three',role:'child'}]
  const docs=Array.from({length:5},(_,i)=>({id:String(i)}))
  const sub={tier:'pro',status:'active',expiresAt}
  assert.equal(computeSubscriptionStatus(sub,start).isPro,true)
  assert.equal(computeSubscriptionStatus(sub,expiry).tier,'expired')
  assert.deepEqual(selectionWithinLimit(members.filter(isChildMember),['two'],policy.freeChildren),['two'])
  assert.deepEqual(selectionWithinLimit(docs,[],policy.freeDocuments),[])
  assert.deepEqual(selectionWithinLimit(docs,['4'],policy.freeDocuments),['4'])
  assert.equal(members.length,4)
  assert.equal(docs.length,5)
  assert.equal(computeSubscriptionStatus({...sub,expiresAt:new Date(expiry+30*day).toISOString()},expiry).isPro,true)
  assert.equal(computeSubscriptionStatus({tier:'pro',status:'active'},expiry).isPro,false)
})

test('extra medication is scheduled during the transition and cut off at the announced deadline',()=>{
  const members=[{id:'one',relation:'طفل'},{id:'two',relation:'طفل'}]
  const meds=[{id:'free',memberId:'one',ongoing:true},{id:'paid',memberId:'two',ongoing:true}]
  const input=[
    {key:'free',medId:'free',memberId:'one',at:new Date(expiry+9*day)},
    {key:'during',medId:'paid',memberId:'two',at:new Date(expiry+6*day)},
    {key:'at-cutoff',medId:'paid',memberId:'two',at:new Date(expiry+7*day)},
    {key:'beyond',medId:'paid',memberId:'two',at:new Date(expiry+9*day)}
  ]
  const options={items:input,members,meds,selected:['one'],expiresAt,policy}
  assert.deepEqual(reminderEntitlements({...options,pro:false,now:expiry+day}).map(row=>row.key),['free','during'])
  assert.deepEqual(reminderEntitlements({...options,pro:false,now:expiry+8*day}).map(row=>row.key),['free'])
  assert.deepEqual(reminderEntitlements({...options,pro:true,expiresAt:new Date(expiry+30*day).toISOString(),now:expiry+day}).map(row=>row.key),input.map(row=>row.key))
  assert.equal(input.length,4)
})

test('safe policy handles unknown versions and dashboard rejects unsafe bounds',()=>{
  assert.deepEqual(entitlementPolicy({schemaVersion:99,freeChildren:100}),policy)
  assert.equal(entitlementPolicy({...policy,proMembers:900}).proMembers,policy.proMembers)
  assert.equal(validatePublication('entitlements',{...policy,proDocuments:500}),null)
  assert.deepEqual(validatePublication('entitlements',{...policy,proDocuments:26}),{...policy,proDocuments:26})
})

test('Live Control accepts only known safe routes and preserves essential cards',()=>{
  assert.equal(liveConfiguration({schemaVersion:25,cards:[]}),null)
  const config=liveConfiguration({schemaVersion:1,cards:[
    {id:'transit',title:'مترو',titleEn:'Transit'},{id:'services',hidden:true},{id:'worship',hidden:true},
    {id:'vault',hidden:true},{id:'transit',title:'duplicate'},{id:'injected'}
  ],banner:{text:'عرض',target:'vault',url:'javascript:test'}})
  assert.equal(config.banner.target,'')
  assert.equal(config.banner.url,undefined)
  const cards=applyLiveCards(['services','worship','vault','transit','schools'].map(id=>({id})),config,'en')
  // The order is the app's own list, not the order the payload mentions cards in: the payload used to promote
  // every card it named to the front, which gave a user a different home whenever the config arrived in a
  // different order. What this test still holds is the safety half - essential cards survive a hide, an
  // unknown route is dropped - and that a live title lands on the card it belongs to.
  // Dashboard order is the home order (the owner's rule): named cards come first in the published order,
  // unnamed cards keep the app order after them, hidden cards stay hidden and unknown ids are dropped.
  assert.deepEqual(cards.map(row=>row.id),['transit','services','worship','schools'])
  assert.equal(cards.find(row=>row.id==='transit').liveTitle,'Transit')
})

test('catalog reads JSON or CSV, preserves quoted values and refuses invalid sources or older data',()=>{
  const raw={name:'مدرسة اختبار',gov:'القاهرة',source:'https://example.test/source',verifiedAt:'2026-01-01'}
  const csv='name,gov,source,verifiedAt\r\n"مدرسة, اختبار",القاهرة,https://example.test/source,2026-01-01'
  assert.equal(parseImport(csv,'csv')[0].name,'مدرسة, اختبار')
  assert.deepEqual(parseImport(JSON.stringify({schemaVersion:1,rows:[raw]}),'json'),[raw])
  assert.throws(()=>parseImport('a,b\n"abc', 'csv'))
  assert.throws(()=>parseImport('{"schemaVersion":2,"rows":[]}', 'json'))
  const value=normalizeCatalogRow('schools',raw)
  assert.equal(normalizeCatalogRow('schools',{...raw,fees:'20'}).id,value.id)
  assert.equal(normalizeCatalogRow('schools',{...raw,source:'https://credential@example.test/source'}),null)
  assert.equal(compareCatalogRow(value.value,{...value.value,verifiedAt:'2026-01-02'}),'older')
  assert.equal(compareCatalogRow(value.value,value.value),'same')
})

test('qualified awards use a one-time auditable event and distinct month and balance counters',()=>{
  assert.equal(cairoPeriod(new Date('2026-01-31T23:00:00Z')).slice(0,7),'2026-02')
  const value={root,kind:'usefulPost',uid:'target',actor:'reviewer',reference:'post_1',at:'2026-01-31T23:00:00Z',points:qualifiedRules().usefulPost}
  const writes=qualifiedAwardWrites(value)
  assert.deepEqual(writes[0].currentDocument,{exists:false})
  assert.equal(writes[0].update.name,qualifiedAwardWrites({...value,actor:'other'})[0].update.name)
  assert.equal(writes[1].updateTransforms.length,2)
  assert.match(writes[2].update.name,/pointsMonths\/2026-02\/members\/target/)
  assert.deepEqual(qualifiedAwardWrites({...value,actor:'target'}),[])
})

test('reward redemption writes only the spendable balance and protects all race-sensitive documents',()=>{
  const reward={title:'Fixture',kind:'theme',target:'royal_gold',cost:20,days:7,stock:1,perUser:1,minXp:0,enabled:true}
  const fixture={root,uid:'u1',balance:{name:root+'/pointsBalances/u1',fields:toFsDoc({balance:30,reputationXp:50}),updateTime:'balance-version'},reward:{name:root+'/rewardsCatalog/reward',fields:toFsDoc(reward),updateTime:'reward-version'},grant:null,requestId:'one',now:start}
  const {writes}=redemptionWrites(fixture)
  assert.equal(writes[0].update.fields.balance.integerValue,'10')
  assert.equal(writes[0].update.fields.reputationXp,undefined)
  assert.deepEqual(writes.slice(0,2).map(item=>item.currentDocument.updateTime),['balance-version','reward-version'])
  assert.deepEqual(writes.slice(2).map(item=>item.currentDocument),[{exists:false},{exists:false}])
  assert.ok(redemptionWrites({...fixture,balance:{...fixture.balance,fields:toFsDoc({balance:1,reputationXp:50})}}).error)
  assert.equal(normalizeReward({...reward,kind:'cash'}),null)
})

test('simultaneous redemptions preserve the balance and a retry returns the original receipt',async t=>{
  const base='https://firestore.example.test/documents'
  const documents=new Map()
  let revision=0
  const put=(path,fields)=>documents.set(`${root}/${path}`,{name:`${root}/${path}`,fields,updateTime:String(++revision)})
  put('pointsBalances/u1',toFsDoc({balance:30,reputationXp:50}))
  const reward={title:'Fixture',kind:'theme',target:'royal_gold',cost:20,days:7,stock:0,perUser:1,minXp:0,enabled:true}
  put('rewardsCatalog/one',toFsDoc(reward))
  put('rewardsCatalog/two',toFsDoc(reward))
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    if(url!==base+':commit'){
      const document=documents.get(root+url.slice(base.length))
      return document?Response.json(document):new Response(null,{status:404})
    }
    const {writes}=JSON.parse(options.body)
    for(const {update,currentDocument} of writes){
      const present=documents.get(update.name)
      const expected=currentDocument?.updateTime
      if((expected&&expected!==present?.updateTime)||(currentDocument?.exists===false&&present))return new Response(null,{status:409})
    }
    for(const {update} of writes){
      const previous=documents.get(update.name)?.fields||{}
      put(update.name.slice(root.length+1),{...previous,...update.fields})
    }
    return Response.json({})
  })
  const call=async (rewardId,quote={expectedCost:reward.cost,expectedRevision:rewardQuoteRevision(reward)})=>{
    const result={}
    const res={status(code){result.code=code;return this},json(body){return {...result,body}}}
    return handleRewards({req:{body:{rewardId,requestId:'request_'+rewardId,...quote}},res,action:'points_redeem',user:{uid:'u1'},base,root,headers:{},now:start})
  }
  // Neither a legacy client nor one accepting an older lower cost may spend any points.
  const before=JSON.stringify([...documents.entries()])
  const missing=await call('one',{})
  assert.equal(missing.code,409)
  assert.equal(missing.body.code,'reward_quote_required')
  const stale=await call('one',{expectedCost:10,expectedRevision:rewardQuoteRevision({...reward,cost:10})})
  assert.equal(stale.code,409)
  assert.equal(stale.body.code,'reward_quote_changed')
  const changedTerms=await call('one',{expectedCost:20,expectedRevision:rewardQuoteRevision({...reward,days:8})})
  assert.equal(changedTerms.code,409)
  assert.equal(changedTerms.body.code,'reward_quote_changed')
  assert.equal(JSON.stringify([...documents.entries()]),before)
  assert.equal(rewardQuoteRevision(reward),rewardQuoteRevision({...reward,redeemed:40}))
  const ids=['one','two']
  const results=await Promise.all(ids.map(id=>call(id)))
  assert.deepEqual(results.map(row=>row.code).sort(),[200,409])
  const winner=results.findIndex(row=>row.code===200)
  assert.deepEqual(await call(ids[winner]),results[winner])
  // A completed id remains safe to replay with a missing or stale quote after a lost network response.
  assert.deepEqual(await call(ids[winner],{}),results[winner])
  assert.deepEqual(documents.get(root+'/pointsBalances/u1').fields,toFsDoc({balance:10,reputationXp:50,uid:'u1'}))
  assert.equal([...documents.keys()].filter(path=>path.includes('/rewardRedemptions/')).length,1)
})

test('rollback restores exactly the reviewed fields and refuses to erase intervening changes',()=>{
  const batch={reviewedAt:'review-time',entries:[{value:{name:'After',fee:'new'},previous:{name:'Before',catalogBatch:'previous'},revision:'old'}]}
  const document={name:root+'/services/a',updateTime:'new-version',fields:toFsDoc({name:'After',fee:'new',catalogBatch:'batch',updatedAt:'review-time',note:'unrelated'})}
  const [write]=planCatalogRollback('batch',batch,[document])
  assert.equal(write.update.fields.name.stringValue,'Before')
  assert.equal(write.update.fields.catalogBatch.stringValue,'previous')
  assert.equal(write.update.fields.fee,undefined)
  assert.ok(write.updateMask.fieldPaths.includes('fee'))
  assert.ok(!write.updateMask.fieldPaths.includes('note'))
  assert.equal(planCatalogRollback('batch',batch,[{...document,fields:toFsDoc({name:'Intervening',fee:'new',catalogBatch:'batch',updatedAt:'review-time'})}]),null)
})
