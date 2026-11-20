import test from 'node:test'
import assert from 'node:assert/strict'
import { catalogEvidence } from '../src/utils/catalogEvidence.js'
import { publicAppearance } from '../src/utils/cosmetics.js'
import { ASSET_SIZES, profileAssets, visibleProfileAsset } from '../src/utils/profileAssets.js'
import { computeSubscriptionStatus } from '../src/utils/proLogic.js'

test('catalog evidence distinguishes a recorded review, stale review and unconfirmed fields',()=>{
  const now=Date.parse('2026-11-22')
  const sourceUrl='https://example.test/source'
  assert.equal(catalogEvidence({sourceUrl,verifiedAt:'2026-11-20'},now).state,'recorded')
  assert.equal(catalogEvidence({sourceUrl,verifiedAt:'2026-01-06'},now).state,'stale')
  assert.equal(catalogEvidence({sourceUrl,verifiedAt:'2026-11-31'},now).state,'unknown')
  assert.equal(catalogEvidence({verifiedAt:'2026-11-20'},now).state,'unknown')
})

test('public cosmetics lock on expiry without removing saved profile choices',()=>{
  const profile={isPro:true,avatarId:'av_pro_1',frameId:'gold',nameColor:'#112233',badges:['pro_supporter','first_post'],proAppearanceUntil:'2026-12-01T00:00:00Z',avatarRewardUntil:'2026-12-02T00:00:00Z'}
  const end=Date.parse(profile.proAppearanceUntil)
  assert.deepEqual(publicAppearance(profile,end-1),{isPro:true,avatarId:'av_pro_1',frameId:'gold',nameColor:'#112233',badges:['pro_supporter','first_post']})
  assert.deepEqual(publicAppearance(profile,end),{isPro:false,avatarId:'av_pro_1',frameId:'default',nameColor:'',badges:['first_post']})
  assert.equal(publicAppearance(profile,end+86400_000).avatarId,'av_1')
  assert.equal(publicAppearance({...profile,proAppearanceUntil:undefined},end-1).isPro,false)
  assert.equal(profile.frameId,'gold')
})

test('uploaded cosmetics enforce art type, exact dimensions and visibility in validation',()=>{
  const {width,height}=ASSET_SIZES.frame
  const header=Buffer.alloc(33)
  Buffer.from([137,80,78,71,13,10,26,10]).copy(header)
  header.write('IHDR',12);header.writeUInt32BE(width,16);header.writeUInt32BE(height,20);header[25]=6
  const row={id:'studio_test',name:'Fixture',kind:'frame',access:'pro',image:'data:image/png;base64,'+header.toString('base64'),enabled:true}
  const normalized=profileAssets({schemaVersion:1,assets:[row]})
  assert.deepEqual(normalized.assets,[row])
  assert.equal(visibleProfileAsset(normalized.assets,row.id,'frame',false),null)
  assert.equal(visibleProfileAsset(normalized.assets,row.id,'avatar',true),null)
  assert.equal(visibleProfileAsset(normalized.assets,row.id,'frame',true).name,'Fixture')
  assert.equal(profileAssets({schemaVersion:1,assets:[{...row,kind:'avatar'}]}),null)
})

test('grace is bounded to its original paid expiry and cannot revive a revoked plan',()=>{
  const paid=Date.parse('2026-11-22T15:00:00Z')
  const end=paid+48*3600_000
  const sub={tier:'pro',status:'active',expiresAt:new Date(paid).toISOString(),graceForExpiry:new Date(paid).toISOString(),graceUntil:new Date(end).toISOString()}
  assert.equal(computeSubscriptionStatus(sub,paid).inRenewalGrace,true)
  assert.equal(computeSubscriptionStatus(sub,end).isPro,false)
  assert.equal(computeSubscriptionStatus({...sub,status:'revoked'},paid).isPro,false)
  assert.equal(computeSubscriptionStatus({...sub,graceForExpiry:'2026-11-21T15:00:00Z'},paid).isPro,false)
})
