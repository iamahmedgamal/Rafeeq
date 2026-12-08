import assert from 'node:assert/strict'
import test from 'node:test'
import {serviceReviewStatus} from '../src/admin/serviceReviewStatus.js'
import {BUILTIN} from '../src/data/services.js'
import {readFileSync} from 'node:fs'
const now=Date.parse('2026-11-22T18:00:00Z')
const scoped={checkedAt:'2026-11-22',checkedFields:['docs','docs','steps'],sourceUrl:'https://example.test/requirements',unresolvedFields:['fees']}
test('fresh field evidence is scoped and never a whole-record current badge',()=>{const r=serviceReviewStatus(scoped,now);assert.equal(r.state,'partial');assert.deepEqual(r.checkedFields,['docs','steps']);assert.deepEqual(r.unresolvedFields,['fees']);assert.equal(r.days,0);assert.ok(!r.label.includes('سارية'))})
test('governance/default dates are not field evidence and legacy record dates stay historical',()=>{assert.equal(serviceReviewStatus({lastVerified:'2026-11-22'},now).date,null);const r=serviceReviewStatus({verifiedAt:'2026-11-01'},now);assert.equal(r.state,'needs_verification');assert.equal(r.date,'2026-11-01');assert.ok(r.dateLabel.includes('مش فحص جديد'))})
test('missing, invalid, future or insecure evidence does not become a current review',()=>{for(const patch of [{checkedAt:'2026-02-30'},{checkedAt:'2026-11-23'},{checkedAt:''},{checkedFields:[]},{sourceUrl:'http://example.test'},{sourceUrl:'javascript:alert(1)'}])assert.equal(serviceReviewStatus({...scoped,...patch},now).state,'needs_verification')})
test('old scoped reviews remain old and Cairo calendar boundaries do not depend on UTC day',()=>{assert.equal(serviceReviewStatus({...scoped,checkedAt:'2026-01-01'},now).state,'stale');assert.equal(serviceReviewStatus({...scoped,checkedAt:'2026-11-23'},Date.parse('2026-11-22T22:30:00Z')).days,0)})
test('current service inventory never upgrades unresolved or unverified rows to a whole-record green claim',()=>{for(const service of BUILTIN){const r=serviceReviewStatus(service,now);assert.ok(['partial','stale','needs_verification'].includes(r.state));assert.ok(!r.label.includes('سارية'));if(service.unresolvedFields?.length)assert.ok(r.unresolvedFields.length>0)}})

test('the service card says what its date is, not just the date',()=>{
  const source=readFileSync(new URL('../src/admin/AdminServices.jsx', import.meta.url),'utf8')
  const card=source.split('\n').find(line=>line.includes('serviceReviewStatus(row.effective).label'))
  assert.ok(card,'the card still shows the status')
  assert.match(card,/dateLabel/,'the date carries the label that says what it is')
  assert.ok(!/\?\s*' · '\s*\+\s*serviceReviewStatus\(row\.effective\)\.date/.test(card),'no bare date next to the status')
  const legacy=serviceReviewStatus({verifiedAt:'2026-11-16'},Date.parse('2026-11-22T18:00:00Z'))
  assert.equal(legacy.date,'2026-11-16')
  assert.ok(legacy.dateLabel.includes('مش فحص جديد'),'a legacy date is labelled as legacy, not as a review')
})
